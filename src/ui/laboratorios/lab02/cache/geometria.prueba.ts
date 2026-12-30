import { describe, expect, it } from 'vitest';
import { escenariosDeCache } from '#dominio/laboratorios/lab02/cache/escenarios.ts';
import { mesaDeCache } from '#dominio/laboratorios/lab02/cache/mesa.ts';
import type {
  ConfiguracionDeMesa,
  EstadoDeMesa,
  SucesoDeMesa,
} from '#dominio/laboratorios/lab02/cache/tipos.ts';
import {
  callesDe,
  claveDe,
  codigoALaVista,
  columnaPedida,
  datoPedido,
  direccionDe,
  gemelaDe,
  lineasEnCamino,
  memoriaDe,
  miniaturaDe,
  nivelesDe,
  pedidosDe,
  peticionVisible,
  rayasDe,
  reglaDe,
  relevoDe,
  sinHuecos,
  usadosDe,
  veredictoDe,
} from './geometria.ts';
import type { Calle } from './geometria.ts';

const { motor } = mesaDeCache;

interface Momento {
  readonly calle: Calle;
  readonly sucesos: readonly SucesoDeMesa[];
}

/** Una escena, tantos pasos después de empezar. */
function alCabo(configuracion: ConfiguracionDeMesa, pasos: number): Momento {
  let estado: EstadoDeMesa = motor.iniciar(configuracion);
  let anterior: EstadoDeMesa | null = null;
  let sucesos: readonly SucesoDeMesa[] = [];
  for (let dado = 0; dado < pasos; dado += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    anterior = estado;
    ({ estado, sucesos } = motor.reducir(estado, accion));
  }
  const [calle] = callesDe(estado, anterior);
  if (calle === undefined) throw new Error('La mesa no tiene ningún programa');
  return { calle, sucesos };
}

function escena(id: (typeof escenariosDeCache)[number]['id'], lado: 'izquierda' | 'derecha' = 'izquierda') {
  const buscada = escenariosDeCache.find((una) => una.id === id);
  const configuracion = lado === 'izquierda' ? buscada?.configuracion : buscada?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`No hay escena «${id}» a la ${lado}`);
  return (pasos: number): Momento => alCabo(configuracion, pasos);
}

describe('la dirección', () => {
  it('se corta por sus bits, y juntos vuelven a dar la dirección', () => {
    const { calle } = escena('partir-una-direccion')(1);
    const peticion = peticionVisible(calle);
    if (peticion === null) throw new Error('No se ha pedido nada');
    const { enHexadecimal, partes } = direccionDe(calle, peticion);
    expect(enHexadecimal).toBe('0x018');
    expect(partes.map(({ parte, numero, bits }) => [parte, numero, bits])).toEqual([
      ['etiqueta', 0, '0000'],
      ['conjunto', 0, '00'],
      ['desplazamiento', 24, '011000'],
    ]);
    expect(Number.parseInt(partes.map(({ bits }) => bits).join(''), 2)).toBe(peticion.direccion);
  });

  it('sin conjuntos solo tiene dos trozos', () => {
    const { calle } = escena('transponer-a-teselas')(1);
    const peticion = peticionVisible(calle);
    if (peticion === null) throw new Error('No se ha pedido nada');
    expect(direccionDe(calle, peticion).partes.map(({ parte }) => parte)).toEqual([
      'etiqueta',
      'desplazamiento',
    ]);
  });

  it('señala la columna en la que cae su byte', () => {
    const leer = escena('partir-una-direccion');
    const { calle } = leer(1);
    expect(columnaPedida(calle, reglaDe(calle))).toBe(3);
    const { calle: antes } = leer(0);
    expect(columnaPedida(antes, reglaDe(antes))).toBeNull();
  });
});

describe('la regla', () => {
  it('pone ocho números por renglón, y dos renglones si en la línea hay dieciséis', () => {
    expect(reglaDe(escena('por-filas-o-por-columnas')(0).calle)).toEqual({
      forma: 'tiras',
      bytesPorCasilla: 8,
      columnas: 8,
      renglones: 1,
    });
    expect(reglaDe(escena('el-salto-de-64')(0).calle)).toMatchObject({ columnas: 8, renglones: 2 });
  });

  it('si en cada línea hay un solo dato, dibuja fichas', () => {
    const { calle } = escena('ocho-que-se-estorban')(1);
    expect(reglaDe(calle)).toMatchObject({ forma: 'fichas', columnas: 1, renglones: 1 });
    expect(columnaPedida(calle, reglaDe(calle))).toBeNull();
  });
});

describe('los niveles', () => {
  it('comparan la etiqueta con las del conjunto buscado, y solo cuando el nivel ha contestado', () => {
    const leer = escena('partir-una-direccion');
    const compara = (pasos: number) =>
      nivelesDe(leer(pasos).calle)[0]?.conjuntos.map(({ vias }) => vias.map((via) => via.compara));
    // El paso 6 pide a[5] y el 7 lo busca: está en la vía 0.
    expect(compara(6)?.[0]).toEqual([null, null]);
    expect(compara(7)?.[0]).toEqual(['igual', null]);
    // El 10 busca a[35] en el mismo conjunto, donde solo está la línea de a[3].
    expect(compara(10)?.[0]).toEqual(['distinta', null]);
    expect(compara(10)?.[1]).toEqual([null, null]);
  });

  it('señalan la próxima en salir si el conjunto está lleno', () => {
    const { calle } = escena('partir-una-direccion')(20);
    expect(nivelesDe(calle)[0]?.conjuntos[0]?.vias.map(({ proxima }) => proxima)).toEqual([true, false]);
  });

  it('con muchos conjuntos salen los del programa, con su sitio guardado, y la caché entera en pequeño', () => {
    const leer = escena('ocho-que-se-estorban');
    const [l1, l2] = nivelesDe(leer(0).calle);
    expect(l1?.conjuntos.map(({ conjunto, existe }) => [conjunto, existe])).toEqual([[0, false]]);
    expect(l2?.conjuntos.map(({ conjunto }) => conjunto)).toEqual([0, 64]);
    expect(l1?.plano).toEqual({ columnas: 64, filas: 8, llenos: [] });
    const [llena, segunda] = nivelesDe(leer(9).calle);
    expect(llena).toMatchObject({ dentro: 8, caben: 512, renglones: 2 });
    expect(llena?.plano?.llenos).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((fila) => [0, fila]));
    // La L2 tiene 128 conjuntos: el 64 cae en la primera columna de la segunda tanda.
    expect(segunda?.plano?.llenos).toContainEqual([0, 8]);
  });
});

describe('lo que se ha usado de cada línea', () => {
  it('por filas, los ocho números; por columnas, uno', () => {
    const filas = escena('por-filas-o-por-columnas')(8).calle;
    expect([...(usadosDe(filas).get(0) ?? [])]).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    const columnas = escena('por-filas-o-por-columnas', 'derecha')(9).calle;
    expect([...(usadosDe(columnas).get(0) ?? [])]).toEqual([1]);
  });

  it('no se inventa nada si el lector ha metido una lectura suya', () => {
    const { configuracion } = escenariosDeCache[0];
    const lento: ConfiguracionDeMesa = { ...configuracion, ritmo: 'acceso' };
    let estado = motor.iniciar(lento);
    ({ estado } = motor.reducir(estado, { tipo: 'acceso' }));
    ({ estado } = motor.reducir(estado, { tipo: 'leer', carril: 0, direccion: 64 }));
    const [calle] = callesDe(estado, null);
    expect(calle === undefined ? null : usadosDe(calle).size).toBe(0);
  });
});

describe('una calle estrecha, que comparte la página con otras', () => {
  const estrecha = escena('cuatro-recorridos');

  it('enseña solo el renglón que lee, y entera los enseña todos', () => {
    const { calle } = estrecha(3);
    expect(codigoALaVista(calle, false)).toEqual([{ linea: 4, texto: '    suma += a[f][c];' }]);
    expect(codigoALaVista(calle, true)).toHaveLength(calle.preparado.codigo.length);
    const ancha = escena('por-filas-o-por-columnas')(3).calle;
    expect(codigoALaVista(ancha, false)).toEqual(codigoALaVista(ancha, true));
  });

  it('dice con menos palabras quién entra y quién sale', () => {
    const relevo = (pasos: number): string | null => {
      const { calle, sucesos } = estrecha(pasos);
      return relevoDe(calle, sucesos, 0);
    };
    expect(relevo(1)).toBe('entra la 0');
    // El reloj es el mismo para los cuatro, y en el paso 29 el primero llega a su tercera línea.
    expect(relevo(29)).toBe('entra la 2, sale la 0');
  });
});

describe('una línea en pequeño', () => {
  const { calle } = escena('cuatro-recorridos')(9);
  const [linea] = nivelesDe(calle)[0]?.conjuntos.flatMap(({ vias }) => vias) ?? [];
  const casillas = linea?.copia?.casillas ?? [];

  it('sube con el valor, y pinta la que se pide de arriba abajo', () => {
    // El programa acaba de leer el tercero, que vale 2. El mayor de los que hay es 99.
    expect(casillas.map(({ valor }) => valor)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    const { tinta, usadas, pedidas } = miniaturaDe(calle, casillas);
    expect(pedidas).toBe('M2 10v-10h1v10z');
    expect(usadas).toBe('M0 10v-1.5h1v1.5zM1 10v-1.5h1v1.5z');
    expect(tinta).toContain('M7 10v-0.6h1v0.6z');
    expect(tinta).not.toContain('M2 ');
  });

  it('se coloca sola si no tiene huecos', () => {
    expect(sinHuecos(casillas)).toBe(true);
    expect(sinHuecos(casillas.slice(1))).toBe(false);
    expect(sinHuecos([])).toBe(true);
  });
});

describe('lo que se cuenta de un paso', () => {
  it('quién echa a quién', () => {
    const leer = escena('tres-motivos-para-fallar');
    const relevo = (pasos: number): string | null => {
      const { calle, sucesos } = leer(pasos);
      return relevoDe(calle, sucesos, 0);
    };
    expect(relevo(0)).toBeNull();
    expect(relevo(1)).toBe('entra la línea 0');
    expect(relevo(4)).toBe('la línea 0 echa a la 2');
    const { calle, sucesos } = escena('por-bloques')(20);
    expect(relevoDe(calle, sucesos, 0)).toBe('entran 9 líneas y salen 9');
  });

  it('cómo ha acabado el acceso, o cuántos fallos ha habido en la vuelta', () => {
    expect(veredictoDe(escena('tres-motivos-para-fallar')(0).calle)).toBeNull();
    expect(veredictoDe(escena('tres-motivos-para-fallar')(4).calle)).toBe('fallo de conflicto');
    expect(veredictoDe(escena('el-salto-de-64')(5).calle)).toBe('1 fallo en 16');
    // Movimiento a movimiento, no se sabe hasta que la caché ha contestado.
    expect(veredictoDe(escena('partir-una-direccion')(6).calle)).toBeNull();
    expect(veredictoDe(escena('partir-una-direccion')(7).calle)).toBe('acierto');
  });

  it('todos los datos de una vuelta, o solo el que se acaba de pedir', () => {
    expect(pedidosDe(escena('el-salto-de-64')(2).calle).size).toBe(16);
    expect([...pedidosDe(escena('por-filas-o-por-columnas')(10).calle)]).toEqual([9]);
    expect(pedidosDe(escena('por-filas-o-por-columnas')(0).calle).size).toBe(0);
  });

  it('lo que va de camino: la línea que sale y el dato que sube', () => {
    const leer = escena('partir-una-direccion');
    expect(lineasEnCamino(leer(22).calle).map(({ id, sentido, entera }) => [id, sentido, entera])).toEqual([
      ['nivel-1/copia-0', 'baja', true],
    ]);
    expect(datoPedido(leer(7).calle)).toBe('5');
    expect(datoPedido(leer(6).calle)).toBeNull();
  });

  it('las rayas de los accesos caben siempre, y cada una dice qué parte ha fallado', () => {
    expect(rayasDe(escena('por-filas-o-por-columnas')(9).calle)).toEqual({
      caben: 64,
      rayas: [1, 0, 0, 0, 0, 0, 0, 0, 1].map((fallos) => ({ fallos })),
    });
    const { caben, rayas } = rayasDe(escena('por-bloques')(64).calle);
    expect(caben).toBeLessThanOrEqual(128);
    expect(rayas).toHaveLength(caben);
  });
});

describe('la memoria', () => {
  it('va por matrices, y dice dónde hay copia de cada línea', () => {
    const { calle } = escena('por-bloques')(20);
    expect(memoriaDe(calle).map(({ nombre, lineas }) => [nombre, lineas.length])).toEqual([
      ['a', 8],
      ['b', 8],
      ['c', 8],
    ]);
    const copiadas = memoriaDe(calle).flatMap(({ lineas }) =>
      lineas.filter(({ copias }) => copias.length > 0),
    );
    expect(copiadas).toHaveLength(8);
  });

  it('se queda con el valor viejo mientras la caché guarda el nuevo', () => {
    const { calle } = escena('escribir-sin-prisa')(24);
    const [enMemoria] = memoriaDe(calle)[0]?.lineas[0]?.casillas ?? [];
    const enCache = nivelesDe(calle)[0]?.conjuntos[0]?.vias[0];
    expect(enMemoria).toMatchObject({ texto: '0', viejo: true, nuevo: false });
    expect(enCache?.sucia).toBe(true);
    expect(enCache?.copia?.casillas[0]).toMatchObject({ texto: '36', viejo: false, nuevo: true });
  });

  it('escribe las direcciones de una lista como direcciones', () => {
    const { calle } = escena('persecucion-de-punteros')(1);
    expect(memoriaDe(calle)[0]?.lineas[0]?.casillas[0]?.texto).toMatch(/^0x[\da-f]{3}$/u);
  });
});

it('la caché sin conjuntos guarda las últimas que se han usado', () => {
  const { lineas, caben } = gemelaDe(escena('tres-motivos-para-fallar')(4).calle);
  expect(caben).toBe(4);
  expect(lineas).toEqual([
    { linea: 0, pedida: true },
    { linea: 4, pedida: false },
    { linea: 2, pedida: false },
  ]);
});

it('la clave solo explica los signos que pueden salir', () => {
  const signos = (calle: Calle): readonly string[] => claveDe(calle).map(([signo]) => signo);
  expect(signos(escena('por-filas-o-por-columnas')(0).calle)).toEqual(['proxima', 'usada', 'copiada']);
  expect(signos(escena('escribir-sin-prisa')(0).calle)).toContain('sucia');
  expect(signos(escena('escribir-sin-prisa', 'derecha')(0).calle)).not.toContain('sucia');
});
