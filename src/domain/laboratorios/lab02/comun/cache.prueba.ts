import { describe, expect, it } from 'vitest';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import {
  NIVELES_ZEN4,
  acceder,
  aplicar,
  bitsDe,
  conjuntosDe,
  crearCache,
  defectosDeAcceso,
  defectosDeConfiguracion,
  lineasDelAcceso,
  partirDireccion,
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

  it('con FIFO se va la que llegó antes, aunque se acabe de usar', () => {
    expect(expulsada(cuatroVias('fifo').ocurridos)).toMatchObject({ linea: 0, via: 0 });
  });

  it('al azar se va la vía que sale del generador con la semilla de la configuración', () => {
    const esperada = tirarEntero(crearAzar(7), 0, 3).valor;
    expect(expulsada(cuatroVias('azar').ocurridos)).toMatchObject({ via: esperada, linea: esperada });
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
  });

  it('pide que un nivel exclusivo y el de encima escriban sin prisa', () => {
    expect(
      defectosDeConfiguracion({
        niveles: [nivel({ escritura: 'inmediata' }), nivelDeAbajo({ inclusion: 'exclusiva' })],
        semilla: 1,
      }),
    ).toEqual(['«L2» guarda lo que echa «L1», y para eso los dos tienen que tener escritura diferida.']);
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

  it('se niega a crear una caché con defectos', () => {
    expect(() => crearCache(unNivel({ bytes: 96 }))).toThrow(RangeError);
  });

  it('explica los accesos que no se pueden hacer', () => {
    expect(defectosDeAcceso(leer(-1))).toEqual([
      'La dirección -1 no existe: una dirección es un número entero desde 0.',
    ]);
    expect(defectosDeAcceso(leer(0, 0))).toEqual([
      'Un acceso lee o escribe entre 1 y 4096 bytes, y este pide 0.',
    ]);
    expect(defectosDeAcceso(leer(2 ** 53))).toEqual([
      'La dirección 9007199254740992 es demasiado grande: este modelo calcula hasta 2⁵³ − 1.',
    ]);
    expect(() => acceder(unNivel(), crearCache(unNivel()), leer(1.5))).toThrow(RangeError);
  });
});
