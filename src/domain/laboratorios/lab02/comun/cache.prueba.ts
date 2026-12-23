import { describe, expect, it } from 'vitest';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import {
  CLASES_DE_FALLO,
  ESCRITURAS,
  INCLUSIONES,
  MAXIMO_DE_BYTES_POR_ACCESO,
  MAXIMO_DE_LINEAS,
  NIVELES_ZEN4,
  REEMPLAZOS,
  TIPOS_DE_ACCESO,
  acceder,
  aplicar,
  bitsDe,
  conjuntosDe,
  crearCache,
  defectosDeAcceso,
  defectosDeConfiguracion,
  lineasDelAcceso,
  partirDireccion,
  proximaVia,
  recorrer,
  ubicar,
} from './cache.ts';
import type {
  Acceso,
  ConfiguracionDeCache,
  EstadoDeCache,
  Nivel,
  NivelDeAbajo,
  Ocurrido,
  SucesoDeCache,
} from './cache.ts';

/** Un nivel de 16 bytes por línea, LRU y con escritura diferida y reserva, salvo lo que se cambie. */
function nivel(cambios: Partial<Nivel> = {}): Nivel {
  return {
    nombre: 'L1',
    bytes: 128,
    vias: 2,
    bytesPorLinea: 16,
    reemplazo: 'lru',
    escritura: 'diferida',
    reservaEnEscritura: true,
    ...cambios,
  };
}

function nivelDeAbajo(cambios: Partial<NivelDeAbajo> = {}): NivelDeAbajo {
  return { ...nivel({ nombre: 'L2' }), inclusion: 'inclusiva', ...cambios };
}

const unNivel = (cambios: Partial<Nivel> = {}): ConfiguracionDeCache => ({
  niveles: [nivel(cambios)],
  semilla: 7,
});

const leer = (direccion: number, bytes = 4): Acceso => ({ tipo: 'lectura', direccion, bytes });
const escribir = (direccion: number, bytes = 4): Acceso => ({ tipo: 'escritura', direccion, bytes });
const modificar = (direccion: number, bytes = 4): Acceso => ({ tipo: 'modificacion', direccion, bytes });

/** Aplica los accesos uno detrás de otro y devuelve lo que ha ocurrido en cada uno. */
function ejecutar(
  configuracion: ConfiguracionDeCache,
  accesos: readonly Acceso[],
): { readonly estado: EstadoDeCache; readonly ocurridos: readonly Ocurrido[] } {
  return recorrer(configuracion, crearCache(configuracion), accesos);
}

const consultas = (ocurrido: Ocurrido) =>
  ocurrido.sucesos.flatMap((suceso) => (suceso.tipo === 'consulta' ? [suceso] : []));

const tipos = (ocurrido: Ocurrido): readonly string[] => ocurrido.sucesos.map(({ tipo }) => tipo);

describe('la geometría de una caché', () => {
  it('parte una dirección en etiqueta, conjunto y desplazamiento', () => {
    // 128 bytes, 2 vías, líneas de 16: 4 conjuntos. 0x1234 es la línea 0x123, que cae en el conjunto 3.
    expect(partirDireccion({ bytes: 128, vias: 2, bytesPorLinea: 16 }, 0x1234)).toEqual({
      linea: 0x123,
      etiqueta: 0x48,
      conjunto: 3,
      desplazamiento: 4,
    });
  });

  it('cuenta los conjuntos y los bits de cada trozo', () => {
    const l1 = { bytes: 32_768, vias: 8, bytesPorLinea: 64 };
    expect(conjuntosDe(l1)).toBe(64);
    expect(bitsDe(l1)).toEqual({ desplazamiento: 6, indice: 6 });
    expect(bitsDe({ bytes: 64, vias: 4, bytesPorLinea: 16 })).toEqual({ desplazamiento: 4, indice: 0 });
  });

  it('parte las direcciones grandes sin perder precisión', () => {
    const l1 = { bytes: 32_768, vias: 8, bytesPorLinea: 64 };
    // Una dirección de la pila de un programa bajo Valgrind: no cabe en 32 bits.
    expect(partirDireccion(l1, 0x1ffefff810)).toEqual({
      linea: 0x7ffbffe0,
      etiqueta: 0x1ffefff,
      conjunto: 0x20,
      desplazamiento: 0x10,
    });
    // Cerca del final de las direcciones de usuario de x86-64: ni la línea cabe en 32 bits.
    expect(partirDireccion(l1, 0x7fffffffe0c8)).toEqual({
      linea: 0x1ffffffff83,
      etiqueta: 0x7fffffffe,
      conjunto: 3,
      desplazamiento: 8,
    });
  });

  it('dice qué líneas toca un acceso, también si cruza el borde', () => {
    expect(lineasDelAcceso(16, leer(0x0e, 4))).toEqual([0, 1]);
    expect(lineasDelAcceso(16, leer(0x0c, 4))).toEqual([0]);
    expect(lineasDelAcceso(16, leer(0x10, 33))).toEqual([1, 2, 3]);
  });
});

describe('una caché LRU de un nivel', () => {
  it('acierta lo que ya tiene y falla lo que no', () => {
    // Las líneas 0, 4 y 8 caen las tres en el conjunto 0, que solo tiene dos vías.
    const { ocurridos } = ejecutar(unNivel(), [leer(0x00), leer(0x40), leer(0x00), leer(0x80), leer(0x40)]);
    expect(ocurridos.map(({ fallo }) => fallo)).toEqual([true, true, false, true, true]);
    expect(ocurridos.map((ocurrido) => consultas(ocurrido)[0]?.clase)).toEqual([
      'primera-vez',
      'primera-vez',
      null,
      'primera-vez',
      'conflicto',
    ]);
  });

  it('echa la línea que lleva más tiempo sin usarse', () => {
    const { ocurridos } = ejecutar(unNivel(), [leer(0x00), leer(0x40), leer(0x00), leer(0x80)]);
    const ultimo = ocurridos[3];
    // La línea 4 (0x40) se usó antes que la 0: se va ella, de la vía 1.
    expect(ultimo?.sucesos.find((suceso) => suceso.tipo === 'expulsion')).toEqual({
      tipo: 'expulsion',
      nivel: 0,
      linea: 4,
      via: 1,
      sucia: false,
    });
    expect(ultimo?.sucesos.find((suceso) => suceso.tipo === 'eleccion')).toEqual({
      tipo: 'eleccion',
      nivel: 0,
      conjunto: 0,
      via: 1,
      criterio: 'lru',
    });
  });

  it('cuenta como de capacidad lo que tampoco cabría en una caché totalmente asociativa', () => {
    // Un solo conjunto de dos vías: es ya totalmente asociativa.
    const { ocurridos } = ejecutar(unNivel({ bytes: 32 }), [leer(0x00), leer(0x10), leer(0x20), leer(0x00)]);
    expect(ocurridos.map((ocurrido) => consultas(ocurrido)[0]?.clase)).toEqual([
      'primera-vez',
      'primera-vez',
      'primera-vez',
      'capacidad',
    ]);
  });

  it('lleva las cuentas del nivel y de los accesos', () => {
    const { estado } = ejecutar(unNivel(), [leer(0x00), leer(0x40), leer(0x00), leer(0x80), leer(0x40)]);
    expect(estado.cuentas).toEqual({ accesos: 5, fallos: 4, lineasDeMemoria: 4, escriturasEnMemoria: 0 });
    const [l1] = estado.niveles;
    expect(l1.cuentas).toEqual({
      consultas: 5,
      aciertos: 1,
      fallos: 4,
      porClase: { 'primera-vez': 3, capacidad: 0, conflicto: 1, inclusion: 0 },
      expulsiones: 2,
      expulsionesSucias: 0,
      invalidaciones: 0,
    });
  });

  it('no clasifica los fallos si se le pide que no lo haga', () => {
    const configuracion: ConfiguracionDeCache = { ...unNivel(), clasificar: false };
    const { estado, ocurridos } = ejecutar(configuracion, [leer(0x00), leer(0x40), leer(0x80), leer(0x00)]);
    expect(ocurridos.map((ocurrido) => consultas(ocurrido)[0]?.clase)).toEqual([null, null, null, null]);
    expect(estado.niveles[0].equivalente).toEqual([]);
    expect(estado.niveles[0].vistas).toEqual([]);
  });

  it('guarda en el estado dónde está cada línea', () => {
    const configuracion = unNivel();
    const { estado } = ejecutar(configuracion, [leer(0x00), escribir(0x44)]);
    expect(ubicar(configuracion, estado, 0, 4)).toEqual({ conjunto: 0, via: 1, sucia: true });
    expect(ubicar(configuracion, estado, 0, 0)).toEqual({ conjunto: 0, via: 0, sucia: false });
    expect(ubicar(configuracion, estado, 0, 8)).toBeNull();
    expect(ubicar(configuracion, estado, 3, 0)).toBeNull();
  });

  it('calcula bien la línea expulsada en conjuntos distintos del cero y cuenta las sucias', () => {
    // 128 B, 2 vías, 16 B/línea -> 4 conjuntos. Las líneas 1, 5 y 9 caen en el conjunto 1.
    const { estado, ocurridos } = ejecutar(unNivel(), [escribir(0x10), leer(0x50), leer(0x90)]);
    expect(ocurridos[2]?.sucesos.find((suceso) => suceso.tipo === 'expulsion')).toEqual({
      tipo: 'expulsion',
      nivel: 0,
      linea: 1,
      via: 0,
      sucia: true,
    });
    expect(estado.niveles[0].cuentas.expulsiones).toBe(1);
    expect(estado.niveles[0].cuentas.expulsionesSucias).toBe(1);
  });

  it('mantiene ordenadas las líneas vistas y las encuentra en accesos separados', () => {
    const configuracion = unNivel({ bytes: 32, vias: 2 });
    let estado = crearCache(configuracion);
    const clases: (string | null)[] = [];
    // Líneas 10, 2, 100, 1, 50: el orden numérico difiere del orden alfabético.
    for (const linea of [10, 2, 100, 1, 50, 2, 100, 1, 10]) {
      const tras = acceder(configuracion, estado, leer(linea * 16));
      estado = tras.estado;
      clases.push(consultas(tras.ocurrido)[0]?.clase ?? null);
    }
    expect(estado.niveles[0].vistas).toEqual([1, 2, 10, 50, 100]);
    expect(clases).toEqual([
      'primera-vez',
      'primera-vez',
      'primera-vez',
      'primera-vez',
      'primera-vez',
      'capacidad',
      'capacidad',
      'capacidad',
      'capacidad',
    ]);
  });

  it('no mete en la caché equivalente un fallo de escritura sin reserva, pero un acierto sí actualiza su orden', () => {
    const configuracion = unNivel({ bytes: 32, vias: 2, reservaEnEscritura: false });
    const { estado, ocurridos } = ejecutar(configuracion, [
      escribir(0x00),
      escribir(0x00),
      leer(0x00),
      leer(0x10),
      escribir(0x00),
      leer(0x20),
      leer(0x00),
    ]);
    // Los dos primeros fallos de escritura no llenan la caché equivalente; el acierto de escritura en la 0
    // la refresca antes de que llegue la 2, así que al volver a leer la 0 ya sigue en la caché.
    expect(ocurridos.map((ocurrido) => consultas(ocurrido)[0]?.clase)).toEqual([
      'primera-vez',
      'primera-vez',
      'primera-vez',
      'primera-vez',
      null,
      'primera-vez',
      null,
    ]);
    expect(estado.niveles[0].equivalente).toEqual([0, 2]);
  });
});

describe('un acceso que cruza el borde de una línea', () => {
  it('busca cada línea por separado y cuenta un solo fallo, como cachegrind', () => {
    const { estado, ocurridos } = ejecutar(unNivel(), [leer(0x0e), leer(0x10, 1), leer(0x1e)]);
    expect(ocurridos.map(({ fallo }) => fallo)).toEqual([true, false, true]);
    expect(ocurridos[0]?.lineas).toEqual([
      { linea: 0, desde: 'memoria' },
      { linea: 1, desde: 'memoria' },
    ]);
    // La segunda mitad del último acceso, la línea 1, sí estaba; la línea 2, no.
    expect(ocurridos[2]?.lineas).toEqual([
      { linea: 1, desde: 0 },
      { linea: 2, desde: 'memoria' },
    ]);
    expect(estado.cuentas.fallos).toBe(2);
    expect(estado.cuentas.accesos).toBe(3);
    expect(estado.niveles[0].cuentas.consultas).toBe(5);
  });
});

describe('las políticas de reemplazo', () => {
  /** Cuatro vías en un solo conjunto: llena las cuatro, vuelve a la 0 y pide una quinta línea. */
  const cuatroVias = (reemplazo: Nivel['reemplazo']) =>
    ejecutar(unNivel({ bytes: 64, vias: 4, reemplazo }), [
      leer(0x00),
      leer(0x10),
      leer(0x20),
      leer(0x30),
      leer(0x00),
      leer(0x40),
    ]);

  const expulsada = (ocurridos: readonly Ocurrido[]) =>
    ocurridos.at(-1)?.sucesos.find((suceso) => suceso.tipo === 'expulsion');

  it('con LRU se va la que lleva más tiempo sin usarse', () => {
    expect(expulsada(cuatroVias('lru').ocurridos)).toMatchObject({ linea: 1, via: 1 });
  });

  it('con el árbol de pseudo-LRU se va la que señalan los bits', () => {
    // Tras llenar 0, 1, 2 y 3 los bits quedan a cero; usar la vía 0 los pone a 1, 1 y 0: la raíz manda
    // a la derecha y el nodo de las vías 2 y 3, a la izquierda. Sale la 2, aunque la LRU sea la 1.
    const { estado, ocurridos } = cuatroVias('arbol');
    expect(expulsada(ocurridos)).toMatchObject({ linea: 2, via: 2 });
    // Y meter la nueva en la vía 2 apunta la raíz a la izquierda y el nodo derecho a la vía 3.
    expect(estado.niveles[0].conjuntos[0]?.arbol).toEqual([0, 1, 1]);
  });

  it('con ocho vías en árbol, los bits de la rama derecha e izquierda eligen la víctima exacta', () => {
    const configuracion = unNivel({ bytes: 128, vias: 8, reemplazo: 'arbol' });
    // Llena las 8 vías (0..7), toca la 5 (derecha, izquierda, derecha -> bits [0, *, 1, *, *, 0, *]) y la 1.
    const accesos = [
      ...Array.from({ length: 8 }, (_, linea) => leer(linea * 16)),
      leer(5 * 16),
      leer(1 * 16),
      leer(8 * 16),
      leer(9 * 16),
    ];
    const { estado, ocurridos } = ejecutar(configuracion, accesos);
    // Tras tocar la 5 y la 1: raíz = 1 (derecha), nodo 2 = 1 (derecha: 6..7), nodo 6 = 0 (izquierda: 6).
    expect(ocurridos[10]?.sucesos.find((suceso) => suceso.tipo === 'expulsion')).toMatchObject({
      linea: 6,
      via: 6,
    });
    // Tras meter la 8 en la vía 6: raíz = 0 (izquierda), nodo 1 = 1 (2..3, pues la 1 se acaba de usar), nodo 4 = 0 (vía 2).
    expect(ocurridos[11]?.sucesos.find((suceso) => suceso.tipo === 'expulsion')).toMatchObject({
      linea: 2,
      via: 2,
    });
    expect(estado.niveles[0].conjuntos[0]?.arbol).toEqual([1, 0, 0, 0, 1, 0, 1]);
  });

  it('con FIFO se va la que llegó antes, aunque se acabe de usar', () => {
    expect(expulsada(cuatroVias('fifo').ocurridos)).toMatchObject({ linea: 0, via: 0 });
  });

  it('al azar se va la vía que sale del generador con la semilla de la configuración', () => {
    const esperada = tirarEntero(crearAzar(7), 0, 3).valor;
    expect(expulsada(cuatroVias('azar').ocurridos)).toMatchObject({ via: esperada, linea: esperada });
  });

  it('al azar avanza el generador en cada expulsión y respeta el número de vías', () => {
    const configuracion: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 32, vias: 2, reemplazo: 'azar' })],
      semilla: 13,
    };
    const primera = tirarEntero(crearAzar(13), 0, 1);
    const segunda = tirarEntero(primera.azar, 0, 1);
    const { estado, ocurridos } = ejecutar(configuracion, [leer(0x00), leer(0x10), leer(0x20), leer(0x30)]);
    expect(ocurridos[2]?.sucesos.find((suceso) => suceso.tipo === 'expulsion')).toMatchObject({
      via: primera.valor,
    });
    expect(ocurridos[3]?.sucesos.find((suceso) => suceso.tipo === 'expulsion')).toMatchObject({
      via: segunda.valor,
    });
    expect(estado.azar).toEqual(segunda.azar);
  });

  it('al azar, con la misma semilla sale lo mismo', () => {
    const configuracion = unNivel({ bytes: 64, vias: 4, reemplazo: 'azar' });
    const accesos = Array.from({ length: 40 }, (_, indice) => leer(((indice * 7) % 9) * 16));
    const una = ejecutar(configuracion, accesos);
    const otra = ejecutar(configuracion, accesos);
    expect(otra).toEqual(una);
  });
});

describe('las políticas de escritura', () => {
  const unaVia = (cambios: Partial<Nivel>) => unNivel({ bytes: 16, vias: 1, ...cambios });

  it('diferida y con reserva: la línea sucia baja a la memoria solo cuando se va', () => {
    const { estado, ocurridos } = ejecutar(unaVia({}), [escribir(0x00), escribir(0x04), escribir(0x10)]);
    expect(tipos(ocurridos[0] ?? { fallo: false, lineas: [], sucesos: [] })).toEqual([
      'consulta',
      'eleccion',
      'relleno',
      'escritura',
      'fin',
    ]);
    expect(ocurridos[2]?.sucesos.filter((suceso) => suceso.tipo === 'envio')).toEqual([
      { tipo: 'envio', nivel: 0, linea: 0, hacia: 'memoria', motivo: 'expulsion' },
    ]);
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 2, escriturasEnMemoria: 1 });
  });

  it('inmediata y sin reserva: cada escritura va a la memoria y la caché no se entera', () => {
    const { estado, ocurridos } = ejecutar(unaVia({ escritura: 'inmediata', reservaEnEscritura: false }), [
      escribir(0x00),
      escribir(0x10),
    ]);
    expect(ocurridos.map(tipos)).toEqual([
      ['consulta', 'envio', 'fin'],
      ['consulta', 'envio', 'fin'],
    ]);
    expect(ocurridos[0]?.lineas).toEqual([{ linea: 0, desde: 'memoria' }]);
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 0, escriturasEnMemoria: 2 });
    expect(estado.niveles[0].conjuntos[0]?.vias).toEqual([null]);
  });

  it('inmediata y con reserva: trae la línea, la deja limpia y escribe también debajo', () => {
    const { estado } = ejecutar(unaVia({ escritura: 'inmediata' }), [escribir(0x00), escribir(0x04)]);
    expect(estado.niveles[0].conjuntos[0]?.vias).toEqual([{ etiqueta: 0, sucia: false }]);
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 1, escriturasEnMemoria: 2, fallos: 1 });
  });

  it('diferida y sin reserva: el fallo de escritura va abajo, y lo que se lee luego se ensucia', () => {
    const { estado } = ejecutar(unaVia({ reservaEnEscritura: false }), [
      escribir(0x00),
      leer(0x00),
      escribir(0x00),
      leer(0x10),
    ]);
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 2, escriturasEnMemoria: 2, fallos: 3 });
  });

  it('una modificación lee y escribe, y cuenta como un solo acceso', () => {
    const { estado, ocurridos } = ejecutar(unaVia({}), [modificar(0x00)]);
    expect(tipos(ocurridos[0] ?? { fallo: false, lineas: [], sucesos: [] })).toEqual([
      'consulta',
      'eleccion',
      'relleno',
      'escritura',
      'fin',
    ]);
    expect(estado.cuentas.accesos).toBe(1);
    expect(estado.niveles[0].conjuntos[0]?.vias).toEqual([{ etiqueta: 0, sucia: true }]);
  });
});

describe('dos niveles', () => {
  const inclusiva: ConfiguracionDeCache = {
    niveles: [nivel({ bytes: 32 }), nivelDeAbajo({ bytes: 32, inclusion: 'inclusiva' })],
    semilla: 1,
  };

  it('el primer fallo trae la línea al segundo nivel y del segundo al primero', () => {
    const { ocurridos } = ejecutar(inclusiva, [leer(0x00)]);
    expect(ocurridos[0]?.sucesos).toEqual([
      expect.objectContaining({ tipo: 'consulta', nivel: 0, linea: 0, via: null, clase: 'primera-vez' }),
      expect.objectContaining({ tipo: 'consulta', nivel: 1, linea: 0, via: null, clase: 'primera-vez' }),
      expect.objectContaining({ tipo: 'eleccion', nivel: 1, via: 0, criterio: 'libre' }),
      expect.objectContaining({ tipo: 'relleno', nivel: 1, linea: 0, via: 0, desde: 'memoria' }),
      expect.objectContaining({ tipo: 'eleccion', nivel: 0, via: 0, criterio: 'libre' }),
      expect.objectContaining({ tipo: 'relleno', nivel: 0, linea: 0, via: 0, desde: 1 }),
      { tipo: 'fin', fallo: true },
    ]);
  });

  it('si el segundo nivel es inclusivo, lo que echa lo pierde también el primero', () => {
    // El primer nivel usa la línea 0 y el segundo no se entera: para él, la 0 es la más vieja.
    const { estado, ocurridos } = ejecutar(inclusiva, [
      leer(0x00),
      leer(0x10),
      leer(0x00),
      leer(0x20),
      leer(0x00),
    ]);
    expect(ocurridos[3]?.sucesos.filter((suceso) => suceso.tipo === 'invalidacion')).toEqual([
      { tipo: 'invalidacion', nivel: 0, linea: 0, via: 0, sucia: false, por: 1 },
    ]);
    expect(
      consultas(ocurridos[4] ?? { fallo: false, lineas: [], sucesos: [] }).map(({ clase }) => clase),
    ).toEqual(['inclusion', 'capacidad']);
    // Y la última lectura vuelve a hacerlo: para traer la 0, el segundo nivel echa la 1, que el primero
    // también tenía.
    expect(ocurridos[4]?.sucesos.filter((suceso) => suceso.tipo === 'invalidacion')).toEqual([
      { tipo: 'invalidacion', nivel: 0, linea: 1, via: 1, sucia: false, por: 1 },
    ]);
    expect(estado.niveles[0].cuentas.invalidaciones).toBe(2);
  });

  it('sin inclusión, la misma historia acierta al final', () => {
    const noInclusiva: ConfiguracionDeCache = {
      ...inclusiva,
      niveles: [nivel({ bytes: 32 }), nivelDeAbajo({ bytes: 32, inclusion: 'no-inclusiva' })],
    };
    const { ocurridos } = ejecutar(noInclusiva, [leer(0x00), leer(0x10), leer(0x00), leer(0x20), leer(0x00)]);
    expect(ocurridos.map(({ fallo }) => fallo)).toEqual([true, true, false, true, false]);
  });

  it('si el segundo nivel es exclusivo, guarda lo que echa el primero y se lo devuelve', () => {
    const exclusiva: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 16, vias: 1 }), nivelDeAbajo({ bytes: 32, inclusion: 'exclusiva' })],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(exclusiva, [leer(0x00), leer(0x10), leer(0x00)]);
    expect(ocurridos[1]?.sucesos).toEqual([
      expect.objectContaining({ tipo: 'consulta', nivel: 0, linea: 1, via: null }),
      expect.objectContaining({ tipo: 'consulta', nivel: 1, linea: 1, via: null }),
      expect.objectContaining({ tipo: 'eleccion', nivel: 0, via: 0, criterio: 'lru' }),
      { tipo: 'expulsion', nivel: 0, linea: 0, via: 0, sucia: false },
      expect.objectContaining({ tipo: 'eleccion', nivel: 1, via: 0, criterio: 'libre' }),
      { tipo: 'relleno', nivel: 1, linea: 0, via: 0, sucia: false, desde: 0 },
      { tipo: 'relleno', nivel: 0, linea: 1, via: 0, sucia: false, desde: 'memoria' },
      { tipo: 'fin', fallo: true },
    ]);
    expect(ocurridos[2]?.sucesos).toContainEqual({
      tipo: 'subida',
      nivel: 1,
      linea: 0,
      via: 0,
      sucia: false,
    });
    expect(ocurridos[2]?.lineas).toEqual([{ linea: 0, desde: 1 }]);
    // Al final cada línea está en un solo nivel.
    expect(ubicar(exclusiva, estado, 0, 0)).not.toBeNull();
    expect(ubicar(exclusiva, estado, 1, 0)).toBeNull();
    expect(ubicar(exclusiva, estado, 1, 1)).not.toBeNull();
  });

  it('una línea sucia que el segundo nivel inclusivo echa baja a la memoria con lo que escribió el primero', () => {
    const configuracion: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 32 }), nivelDeAbajo({ bytes: 32 })],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(configuracion, [
      escribir(0x00),
      leer(0x10),
      leer(0x00),
      leer(0x20),
    ]);
    // La 0 está sucia en el primer nivel; el segundo la echa sin saberlo y la escribe en la memoria.
    expect(ocurridos[3]?.sucesos).toContainEqual({
      tipo: 'invalidacion',
      nivel: 0,
      linea: 0,
      via: 0,
      sucia: true,
      por: 1,
    });
    expect(ocurridos[3]?.sucesos).toContainEqual({
      tipo: 'envio',
      nivel: 1,
      linea: 0,
      hacia: 'memoria',
      motivo: 'expulsion',
    });
    expect(estado.cuentas.escriturasEnMemoria).toBe(1);
  });

  it('ordena numéricamente las líneas quitadas por inclusión y limpia la marca cuando vuelven', () => {
    const configuracion: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 64, vias: 4 }), nivelDeAbajo({ bytes: 32, vias: 2, inclusion: 'inclusiva' })],
      semilla: 1,
    };
    let estado = crearCache(configuracion);
    for (const linea of [10, 2, 100, 1, 50]) {
      estado = acceder(configuracion, estado, leer(linea * 16)).estado;
    }
    expect(estado.niveles[0].quitadas).toEqual([2, 10, 100]);
    const regreso = acceder(configuracion, estado, leer(10 * 16));
    expect(consultas(regreso.ocurrido)[0]?.clase).toBe('inclusion');
    expect(regreso.estado.niveles[0].quitadas).not.toContain(10);
  });

  it('una línea sucia que baja entera al segundo nivel no inclusivo entra sin leer de memoria', () => {
    const diferida: ConfiguracionDeCache = {
      niveles: [
        nivel({ bytes: 16, vias: 1 }),
        nivelDeAbajo({ bytes: 16, vias: 1, inclusion: 'no-inclusiva', escritura: 'diferida' }),
      ],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(diferida, [escribir(0x00), leer(0x10)]);
    // Al leer 0x10, L2 reemplaza 0 por 1; luego L1 echa 0 sucia y L2 la guarda entera y sucia desde L1.
    expect(ocurridos[1]?.sucesos).toContainEqual({
      tipo: 'relleno',
      nivel: 1,
      linea: 0,
      via: 0,
      sucia: true,
      desde: 0,
    });
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 2, escriturasEnMemoria: 0 });
    expect(ubicar(diferida, estado, 1, 0)).toEqual({ conjunto: 0, via: 0, sucia: true });
  });

  it('si el segundo nivel escribe de forma inmediata, una expulsión sucia desde arriba baja también a la memoria', () => {
    const inmediata: ConfiguracionDeCache = {
      niveles: [
        nivel({ bytes: 16, vias: 1 }),
        nivelDeAbajo({ bytes: 16, vias: 1, inclusion: 'no-inclusiva', escritura: 'inmediata' }),
      ],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(inmediata, [escribir(0x00), leer(0x10)]);
    expect(ocurridos[1]?.sucesos).toContainEqual({
      tipo: 'relleno',
      nivel: 1,
      linea: 0,
      via: 0,
      sucia: false,
      desde: 0,
    });
    expect(ocurridos[1]?.sucesos).toContainEqual({
      tipo: 'envio',
      nivel: 1,
      linea: 0,
      hacia: 'memoria',
      motivo: 'inmediata',
    });
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 2, escriturasEnMemoria: 1 });
  });

  it('un acierto en el primer nivel cuenta como acierto aunque una escritura inmediata falle en el segundo', () => {
    const configuracion: ConfiguracionDeCache = {
      niveles: [
        nivel({ bytes: 32, vias: 2, escritura: 'inmediata' }),
        nivelDeAbajo({ bytes: 16, vias: 1, inclusion: 'no-inclusiva', escritura: 'diferida' }),
      ],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(configuracion, [leer(0x00), leer(0x10), escribir(0x00)]);
    // L1 tiene 0 y 1; L2 solo tiene 1. Escribir 0 acierta en L1 y falla en L2.
    expect(ocurridos[2]?.fallo).toBe(false);
    expect(consultas(ocurridos[2] ?? { fallo: false, lineas: [], sucesos: [] })).toEqual([
      expect.objectContaining({ nivel: 0, via: 0 }),
      expect.objectContaining({ nivel: 1, via: null }),
    ]);
    expect(estado.cuentas.fallos).toBe(2);
    expect(estado.cuentas.escriturasEnMemoria).toBe(0);
  });

  it('una escritura sin reserva que falla en el primer nivel obliga al segundo a traer la línea', () => {
    const configuracion: ConfiguracionDeCache = {
      niveles: [
        nivel({ bytes: 16, vias: 1, reservaEnEscritura: false }),
        nivelDeAbajo({ bytes: 16, vias: 1, inclusion: 'no-inclusiva', reservaEnEscritura: true }),
      ],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(configuracion, [escribir(0x00)]);
    expect(ocurridos[0]?.sucesos).toContainEqual({
      tipo: 'relleno',
      nivel: 1,
      linea: 0,
      via: 0,
      sucia: false,
      desde: 'memoria',
    });
    expect(estado.cuentas).toMatchObject({ lineasDeMemoria: 1, escriturasEnMemoria: 0 });
    expect(ubicar(configuracion, estado, 1, 0)).toEqual({ conjunto: 0, via: 0, sucia: true });
  });

  it('en un nivel exclusivo, una línea sucia sube sucia y no cuenta como invalidación ni llena la equivalente al fallar', () => {
    const exclusiva: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 16, vias: 1 }), nivelDeAbajo({ bytes: 32, inclusion: 'exclusiva' })],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(exclusiva, [escribir(0x00), leer(0x10), leer(0x00)]);
    expect(ocurridos[2]?.sucesos).toContainEqual({
      tipo: 'subida',
      nivel: 1,
      linea: 0,
      via: 0,
      sucia: true,
    });
    expect(ubicar(exclusiva, estado, 0, 0)).toEqual({ conjunto: 0, via: 0, sucia: true });
    expect(estado.niveles[1]?.cuentas.invalidaciones).toBe(0);
    expect(estado.niveles[1]?.quitadas).toEqual([]);
    // La línea 0 salió por subida, así que solo queda la 1 en la equivalente del nivel exclusivo.
    expect(estado.niveles[1]?.equivalente).toEqual([1]);
    expect(estado.cuentas.lineasDeMemoria).toBe(2);
  });
});

describe('lo que se apunta para clasificar los fallos', () => {
  it('un fallo de lectura en un nivel exclusivo no mete la línea en su caché equivalente', () => {
    const exclusiva: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 16, vias: 1 }), nivelDeAbajo({ bytes: 32, inclusion: 'exclusiva' })],
      semilla: 1,
    };
    const { estado } = ejecutar(exclusiva, [leer(0x00), leer(0x10)]);
    // La 1 ha pasado de largo hacia el primer nivel; el exclusivo solo ha guardado la 0 que este echó.
    expect(estado.niveles[1]?.equivalente).toEqual([0]);
  });

  it('sin clasificar no se apunta nada, tampoco lo que quita un nivel inclusivo', () => {
    const inclusiva: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 32 }), nivelDeAbajo({ bytes: 16, vias: 1 })],
      semilla: 1,
      clasificar: false,
    };
    const { estado } = ejecutar(inclusiva, [leer(0x00), leer(0x10)]);
    expect(estado.niveles[0].cuentas.invalidaciones).toBe(1);
    expect(estado.niveles[0]).toMatchObject({ equivalente: [], vistas: [], quitadas: [] });
  });

  it('un acierto comparte con el estado anterior la lista de líneas vistas', () => {
    const configuracion = unNivel();
    const { estado } = ejecutar(configuracion, [leer(0x00)]);
    const tras = acceder(configuracion, estado, leer(0x04)).estado;
    expect(tras.niveles[0].vistas).toBe(estado.niveles[0].vistas);
  });
});

describe('tres niveles', () => {
  it('una línea sucia que baja entera a un nivel quita la copia vieja del exclusivo de debajo', () => {
    // Una línea por nivel arriba; debajo, un tercero exclusivo del segundo con sitio para cuatro.
    const pequeno = { bytes: 4, vias: 1, bytesPorLinea: 4 };
    const configuracion: ConfiguracionDeCache = {
      niveles: [
        nivel(pequeno),
        nivelDeAbajo({ ...pequeno, inclusion: 'no-inclusiva' }),
        nivelDeAbajo({ nombre: 'L3', bytes: 16, vias: 4, bytesPorLinea: 4, inclusion: 'exclusiva' }),
      ],
      semilla: 1,
    };
    const { estado, ocurridos } = ejecutar(configuracion, [modificar(0), leer(4)]);
    // Al traer la 1, el segundo nivel echa la 0 limpia al tercero, y el primero echa la 0 sucia al
    // segundo. La copia del tercero es vieja: tiene que irse.
    expect(ocurridos[1]?.sucesos).toContainEqual({
      tipo: 'subida',
      nivel: 2,
      linea: 0,
      via: 0,
      sucia: false,
    });
    expect(ubicar(configuracion, estado, 1, 0)).toEqual({ conjunto: 0, via: 0, sucia: true });
    expect(ubicar(configuracion, estado, 2, 0)).toBeNull();
    expect(ubicar(configuracion, estado, 2, 1)).not.toBeNull();
  });

  it('busca la copia vieja en todos los exclusivos de debajo, aunque no esté en el primero', () => {
    const una = { bytes: 4, vias: 1, bytesPorLinea: 4 };
    const cuatro = { bytes: 16, vias: 4, bytesPorLinea: 4 };
    const configuracion: ConfiguracionDeCache = {
      niveles: [
        nivel({ bytes: 8, vias: 2, bytesPorLinea: 4 }),
        nivelDeAbajo({ ...una, inclusion: 'no-inclusiva' }),
        nivelDeAbajo({ ...una, nombre: 'L3', inclusion: 'exclusiva' }),
        nivelDeAbajo({ ...cuatro, nombre: 'L4', inclusion: 'exclusiva' }),
      ],
      semilla: 1,
    };
    // La 0 se queda sucia arriba mientras su copia vieja baja al tercero y luego al cuarto. El último
    // acceso echa la 0 del primero: el tercero ya no la tiene y hay que quitarla del cuarto.
    const { estado, ocurridos } = ejecutar(configuracion, [
      modificar(0),
      leer(4),
      leer(0),
      leer(8),
      leer(8),
      leer(12),
    ]);
    expect(ocurridos[5]?.sucesos).toContainEqual({
      tipo: 'subida',
      nivel: 3,
      linea: 0,
      via: 0,
      sucia: false,
    });
    expect(ubicar(configuracion, estado, 1, 0)).toEqual({ conjunto: 0, via: 0, sucia: true });
    expect(ubicar(configuracion, estado, 3, 0)).toBeNull();
  });
});

describe('aplicar un suceso', () => {
  it('rehace el estado paso a paso con los sucesos de un acceso', () => {
    const configuracion: ConfiguracionDeCache = {
      niveles: [nivel({ bytes: 32 }), nivelDeAbajo({ bytes: 64, vias: 4, reemplazo: 'arbol' })],
      semilla: 3,
    };
    const accesos = [escribir(0x00), leer(0x10), modificar(0x20), leer(0x00), leer(0x30)];
    let estado = crearCache(configuracion);
    for (const acceso of accesos) {
      const { estado: despues, ocurrido } = acceder(configuracion, estado, acceso);
      const rehecho = ocurrido.sucesos.reduce<EstadoDeCache>(
        (previo, suceso: SucesoDeCache) => aplicar(configuracion, previo, suceso),
        estado,
      );
      expect(rehecho).toEqual(despues);
      estado = despues;
    }
  });

  it('una expulsión deja la vía libre antes de que llegue la línea nueva', () => {
    const configuracion = unNivel({ bytes: 32 });
    const { estado } = ejecutar(configuracion, [leer(0x00), leer(0x10)]);
    const tras = aplicar(configuracion, estado, {
      tipo: 'expulsion',
      nivel: 0,
      linea: 0,
      via: 0,
      sucia: false,
    });
    expect(tras.niveles[0].conjuntos[0]).toMatchObject({ vias: [null, { etiqueta: 1 }], orden: [1] });
    expect(ubicar(configuracion, tras, 0, 0)).toBeNull();
  });

  it('echar de una vía que ya estaba libre no toca el orden de las demás', () => {
    const configuracion = unNivel({ bytes: 32 });
    const { estado } = ejecutar(configuracion, [leer(0x00)]);
    const tras = aplicar(configuracion, estado, {
      tipo: 'expulsion',
      nivel: 0,
      linea: 1,
      via: 1,
      sucia: false,
    });
    expect(tras.niveles[0].conjuntos[0]?.orden).toEqual([0]);
  });

  it('no se rompe si recibe un suceso con un nivel o una vía que no existen', () => {
    const configuracion = unNivel();
    const inicial = crearCache(configuracion);
    const fueraDeRango: readonly SucesoDeCache[] = [
      { tipo: 'expulsion', nivel: 0, linea: 0, via: -1, sucia: false },
      { tipo: 'expulsion', nivel: 0, linea: 0, via: 2, sucia: false },
      { tipo: 'expulsion', nivel: 0, linea: 0, via: 0.5, sucia: false },
      { tipo: 'relleno', nivel: 5, linea: 0, via: 0, sucia: false, desde: 'memoria' },
      { tipo: 'escritura', nivel: 0, linea: 0, via: 0, ensucia: true },
    ];
    for (const suceso of fueraDeRango) {
      expect(aplicar(configuracion, inicial, suceso)).toEqual(inicial);
    }
  });
});

describe('la vía a la que iría una línea nueva', () => {
  it('es la primera libre mientras quede alguna', () => {
    const configuracion = unNivel({ vias: 4, bytes: 256 });
    expect(proximaVia(configuracion, crearCache(configuracion), 0, 0)).toEqual({ via: 0, criterio: 'libre' });
    const { estado } = ejecutar(configuracion, [leer(0)]);
    expect(proximaVia(configuracion, estado, 0, 0)).toEqual({ via: 1, criterio: 'libre' });
  });

  it.each(REEMPLAZOS)('con el conjunto lleno, es la misma que echa después el reemplazo %s', (reemplazo) => {
    const configuracion = unNivel({ vias: 4, bytes: 64, reemplazo });
    // Cuatro líneas llenan el único conjunto; repetir la primera hace que LRU y FIFO no elijan la misma.
    const { estado } = ejecutar(configuracion, [leer(0), leer(16), leer(32), leer(48), leer(0)]);
    const prevista = proximaVia(configuracion, estado, 0, 0);
    const eleccion = acceder(configuracion, estado, leer(64)).ocurrido.sucesos.find(
      ({ tipo }) => tipo === 'eleccion',
    );
    expect(eleccion).toMatchObject({ ...prevista, criterio: reemplazo });
  });

  it('no existe en un nivel o en un conjunto que no hay', () => {
    const configuracion = unNivel();
    const vacia = crearCache(configuracion);
    expect(proximaVia(configuracion, vacia, 1, 0)).toBeNull();
    expect(proximaVia(configuracion, vacia, 0, 4)).toBeNull();
  });
});

describe('constantes y perfiles', () => {
  it('expone las listas cerradas de políticas y la jerarquía exacta de Zen 4', () => {
    expect(REEMPLAZOS).toEqual(['lru', 'arbol', 'fifo', 'azar']);
    expect(ESCRITURAS).toEqual(['diferida', 'inmediata']);
    expect(INCLUSIONES).toEqual(['inclusiva', 'exclusiva', 'no-inclusiva']);
    expect(TIPOS_DE_ACCESO).toEqual(['lectura', 'escritura', 'modificacion']);
    expect(CLASES_DE_FALLO).toEqual(['primera-vez', 'capacidad', 'conflicto', 'inclusion']);
    expect(
      NIVELES_ZEN4.map(({ nombre, bytes, vias, bytesPorLinea, reservaEnEscritura }) => ({
        nombre,
        bytes,
        vias,
        bytesPorLinea,
        reservaEnEscritura,
      })),
    ).toEqual([
      { nombre: 'L1d', bytes: 32 * 1024, vias: 8, bytesPorLinea: 64, reservaEnEscritura: true },
      { nombre: 'L2', bytes: 1024 * 1024, vias: 8, bytesPorLinea: 64, reservaEnEscritura: true },
      { nombre: 'L3', bytes: 16 * 1024 * 1024, vias: 16, bytesPorLinea: 64, reservaEnEscritura: true },
    ]);
  });
});

describe('lo que no vale', () => {
  it('explica cada defecto de una configuración', () => {
    const defectos = defectosDeConfiguracion({
      niveles: [
        nivel({ nombre: '', bytesPorLinea: 48 }),
        nivelDeAbajo({ nombre: 'L2', bytes: 96, vias: 3, reemplazo: 'arbol', inclusion: 'exclusiva' }),
      ],
      semilla: 1,
    });
    expect(defectos).toEqual([
      'El primer nivel no tiene nombre.',
      'Las líneas del primer nivel miden 48 bytes, y tienen que medir una potencia de dos.',
      'El pseudo-LRU en árbol de «L2» necesita un número de vías que sea potencia de dos, y tiene 3.',
      'Todos los niveles tienen que usar líneas del mismo tamaño, y «L2» usa 16 bytes.',
    ]);
  });

  it('rechaza los conjuntos que no son potencia de dos', () => {
    expect(defectosDeConfiguracion(unNivel({ bytes: 96 }))).toEqual([
      '«L1» tiene 3 conjuntos, y el número de conjuntos tiene que ser una potencia de dos.',
    ]);
    expect(defectosDeConfiguracion(unNivel({ bytes: 100 }))).toEqual([
      '«L1» no se reparte en conjuntos enteros: 100 bytes no son un múltiplo de 2 vías de 16 bytes.',
    ]);
    expect(defectosDeConfiguracion(unNivel({ bytes: 20, vias: 1 }))).toEqual([
      '«L1» no se reparte en conjuntos enteros: 20 bytes no son un múltiplo de 1 vía de 16 bytes.',
    ]);
  });

  it('admite una caché de un solo byte, tres vías fuera del árbol y hasta el límite de líneas', () => {
    expect(defectosDeConfiguracion(unNivel({ bytes: 1, vias: 1, bytesPorLinea: 1 }))).toEqual([]);
    expect(defectosDeConfiguracion(unNivel({ bytes: 48, vias: 3, reemplazo: 'lru' }))).toEqual([]);
    expect(defectosDeConfiguracion(unNivel({ bytes: MAXIMO_DE_LINEAS, vias: 1, bytesPorLinea: 1 }))).toEqual(
      [],
    );
    expect(
      defectosDeConfiguracion(unNivel({ bytes: MAXIMO_DE_LINEAS * 2, vias: 1, bytesPorLinea: 1 })),
    ).toEqual([
      `«L1» tiene ${MAXIMO_DE_LINEAS * 2} líneas, y este modelo admite como mucho ${MAXIMO_DE_LINEAS}.`,
    ]);
  });

  it('señala tamaños, vías, líneas y semillas que no son enteros positivos', () => {
    expect(defectosDeConfiguracion(unNivel({ bytesPorLinea: 0, vias: 0, bytes: 0 }))).toEqual([
      'Las líneas de «L1» miden 0 bytes, y tienen que medir una potencia de dos.',
      '«L1» necesita un número entero de vías desde 1, y tiene 0.',
      '«L1» necesita un tamaño entero en bytes, mayor que cero, y tiene 0.',
    ]);
    expect(
      defectosDeConfiguracion(unNivel({ bytesPorLinea: 1.5, vias: 1.5, bytes: 1.5, reemplazo: 'arbol' })),
    ).toEqual([
      'Las líneas de «L1» miden 1.5 bytes, y tienen que medir una potencia de dos.',
      '«L1» necesita un número entero de vías desde 1, y tiene 1.5.',
      '«L1» necesita un tamaño entero en bytes, mayor que cero, y tiene 1.5.',
    ]);
    expect(defectosDeConfiguracion({ niveles: [nivel()], semilla: 1.5 })).toEqual([
      'La semilla tiene que ser un número entero, y es 1.5.',
    ]);
  });

  it('nombra con ordinales hasta ocho niveles sin nombre y con número a partir del noveno', () => {
    const sinNombre: readonly [Nivel, ...NivelDeAbajo[]] = [
      nivel({ nombre: '   ' }),
      ...Array.from({ length: 8 }, () => nivelDeAbajo({ nombre: ' ' })),
    ];
    expect(defectosDeConfiguracion({ niveles: sinNombre, semilla: 1 })).toEqual([
      'El primer nivel no tiene nombre.',
      'El segundo nivel no tiene nombre.',
      'El tercer nivel no tiene nombre.',
      'El cuarto nivel no tiene nombre.',
      'El quinto nivel no tiene nombre.',
      'El sexto nivel no tiene nombre.',
      'El séptimo nivel no tiene nombre.',
      'El octavo nivel no tiene nombre.',
      'El nivel 9 no tiene nombre.',
    ]);
  });

  it('pide que un nivel exclusivo y el de encima escriban sin prisa', () => {
    expect(
      defectosDeConfiguracion({
        niveles: [nivel({ escritura: 'inmediata' }), nivelDeAbajo({ inclusion: 'exclusiva' })],
        semilla: 1,
      }),
    ).toEqual(['«L2» guarda lo que echa «L1», y para eso los dos tienen que tener escritura diferida.']);
    expect(
      defectosDeConfiguracion({
        niveles: [nivel({ nombre: '' }), nivelDeAbajo({ escritura: 'inmediata', inclusion: 'exclusiva' })],
        semilla: 1,
      }),
    ).toEqual([
      'El primer nivel no tiene nombre.',
      '«L2» guarda lo que echa el primer nivel, y para eso los dos tienen que tener escritura diferida.',
    ]);
    expect(
      defectosDeConfiguracion({
        niveles: [
          nivel({ escritura: 'inmediata' }),
          nivelDeAbajo({ escritura: 'inmediata', inclusion: 'no-inclusiva' }),
        ],
        semilla: 1,
      }),
    ).toEqual([]);
  });

  it('detecta políticas, inclusiones y tipos de acceso desconocidos al llegar de fuera', () => {
    expect(
      Reflect.apply(defectosDeConfiguracion, undefined, [
        {
          niveles: [
            { ...nivel(), reemplazo: 'mru', escritura: 'lenta', reservaEnEscritura: 'si' },
            nivel({ nombre: 'L2' }),
            { ...nivelDeAbajo({ nombre: 'L3' }), inclusion: 'rara' },
            { ...nivelDeAbajo({ nombre: 'L4' }), inclusion: 42 },
          ],
          semilla: 1,
        },
      ]),
    ).toEqual([
      '«L1» no sabe reemplazar con «mru»: sabe lru, arbol, fifo y azar.',
      '«L1» no sabe escribir de forma «lenta»: sabe diferida e inmediata.',
      '«L1» tiene que decir con sí o no si reserva en escritura.',
      '«L2» tiene que decir qué guarda de los niveles de encima: le falta «inclusion».',
      '«L3» no entiende la inclusión «rara»: puede ser inclusiva, exclusiva o no-inclusiva.',
      '«L4» no entiende la inclusión «number»: puede ser inclusiva, exclusiva o no-inclusiva.',
    ]);
    expect(Reflect.apply(defectosDeAcceso, undefined, [{ tipo: 'borrar', direccion: 0, bytes: 4 }])).toEqual([
      '«borrar» no es un acceso: puede ser lectura, escritura o modificacion.',
    ]);
  });

  it('no deja nombres repetidos ni inclusión en el primer nivel', () => {
    expect(
      defectosDeConfiguracion({
        niveles: [nivelDeAbajo({ nombre: 'L1' }), nivelDeAbajo({ nombre: 'L1' })],
        semilla: 1,
      }),
    ).toEqual([
      'El primer nivel no tiene ningún nivel encima: sobra su «inclusion».',
      'Hay dos niveles que se llaman «L1».',
    ]);
  });

  it('acepta la jerarquía de Zen 4', () => {
    expect(defectosDeConfiguracion({ niveles: NIVELES_ZEN4, semilla: 1, clasificar: false })).toEqual([]);
  });

  it('se niega a crear una caché con defectos y junta los mensajes con espacios', () => {
    expect(() => crearCache(unNivel({ nombre: '', bytes: 96 }))).toThrow(
      'El primer nivel no tiene nombre. El primer nivel tiene 3 conjuntos, y el número de conjuntos tiene que ser una potencia de dos.',
    );
  });

  it('exige que el estado y la configuración encajen en acceder, recorrer y aplicar', () => {
    const una = unNivel();
    const otraPorNiveles: ConfiguracionDeCache = { niveles: [nivel(), nivelDeAbajo()], semilla: 7 };
    const otraPorConjuntos = unNivel({ bytes: 256 });
    const invalida = unNivel({ bytes: 96 });
    const estado = crearCache(una);
    const fin: SucesoDeCache = { tipo: 'fin', fallo: false };

    for (const mala of [otraPorNiveles, otraPorConjuntos]) {
      expect(() => acceder(mala, estado, leer(0))).toThrow(
        'El estado no es de una caché con esta configuración.',
      );
      expect(() => recorrer(mala, estado, [leer(0)])).toThrow(
        'El estado no es de una caché con esta configuración.',
      );
      expect(() => aplicar(mala, estado, fin)).toThrow(
        'El estado no es de una caché con esta configuración.',
      );
    }
    expect(() => acceder(invalida, estado, leer(0))).toThrow(RangeError);
    expect(() => recorrer(invalida, estado, [leer(0)])).toThrow(RangeError);
    expect(() => aplicar(invalida, estado, fin)).toThrow(RangeError);
  });

  it('compara todos los niveles, y dice el defecto antes que el desajuste', () => {
    const noEncaja = 'El estado no es de una caché con esta configuración.';
    const dos: ConfiguracionDeCache = { niveles: [nivel(), nivelDeAbajo()], semilla: 7 };
    const otroSegundo: ConfiguracionDeCache = {
      niveles: [nivel(), nivelDeAbajo({ bytes: 256 })],
      semilla: 7,
    };
    // Sobra un nivel en el estado, y luego el que no coincide es solo el segundo.
    expect(() => acceder(unNivel(), crearCache(dos), leer(0))).toThrow(noEncaja);
    expect(() => acceder(otroSegundo, crearCache(dos), leer(0))).toThrow(noEncaja);
    expect(() => acceder({ ...unNivel(), semilla: 0.5 }, crearCache(unNivel()), leer(0))).toThrow(
      'La semilla tiene que ser un número entero, y es 0.5.',
    );
  });

  it('explica los accesos que no se pueden hacer y admite los extremos válidos', () => {
    expect(defectosDeAcceso(leer(-1))).toEqual([
      'La dirección -1 no existe: una dirección es un número entero desde 0.',
    ]);
    expect(defectosDeAcceso(leer(0, 0))).toEqual([
      'Un acceso lee o escribe entre 1 y 4096 bytes, y este pide 0.',
    ]);
    expect(defectosDeAcceso(leer(0, MAXIMO_DE_BYTES_POR_ACCESO))).toEqual([]);
    expect(defectosDeAcceso(leer(0, MAXIMO_DE_BYTES_POR_ACCESO + 1))).toEqual([
      `Un acceso lee o escribe entre 1 y ${MAXIMO_DE_BYTES_POR_ACCESO} bytes, y este pide ${MAXIMO_DE_BYTES_POR_ACCESO + 1}.`,
    ]);
    expect(defectosDeAcceso(leer(Number.MAX_SAFE_INTEGER - MAXIMO_DE_BYTES_POR_ACCESO))).toEqual([]);
    expect(defectosDeAcceso(leer(2 ** 53))).toEqual([
      'La dirección 9007199254740992 es demasiado grande: este modelo calcula hasta 2⁵³ − 1.',
    ]);
    expect(() => acceder(unNivel(), crearCache(unNivel()), leer(1.5))).toThrow(RangeError);
  });
});
