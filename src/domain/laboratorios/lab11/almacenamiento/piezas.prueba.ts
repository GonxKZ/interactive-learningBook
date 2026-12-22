import { describe, expect, it } from 'vitest';
import { enRenglones } from '../_pruebas/pieza.ts';
import type { Medidas, Operacion } from './comun.ts';
import { iniciar } from './estado.ts';
import type { AccionDeAlmacen, ConfiguracionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import type { FormaDeLsm } from './lsm.ts';
import { motorDeAlmacen } from './motor.ts';

const MEDIDAS: Medidas = { pagina: 512, celda: 100, clave: 92, cabeceraDeApunte: 24 };
const FORMA: FormaDeLsm = {
  politica: 'niveles',
  enMemoria: 3,
  enNivelCero: 2,
  razon: 3,
  porTabla: 3,
  porPagina: 4,
  bitsPorClave: 10,
};

const arbol: ConfiguracionDeAlmacen = {
  motor: 'arbol',
  medidas: MEDIDAS,
  marcos: 4,
  controlCada: 0,
  forma: FORMA,
  deUnaVez: 0,
  quitadas: [],
  cortes: 0,
  previas: [10, 20, 30, 40, 50, 60],
  pedidos: [],
  guion: [],
};
const lsm: ConfiguracionDeAlmacen = { ...arbol, motor: 'lsm' };

const pon = (clave: number): Operacion => ({ tipo: 'pon', clave });
const borra = (clave: number): Operacion => ({ tipo: 'borra', clave });
const lee = (clave: number): Operacion => ({ tipo: 'lee', clave });

const ver = (estado: EstadoDeAlmacen, id: string): string => enRenglones(motorDeAlmacen.examinar(estado, id));

/** Sigue hasta que no quede nada por hacer, o hasta que se cumpla algo. */
function seguir(
  partida: EstadoDeAlmacen,
  basta: (estado: EstadoDeAlmacen) => boolean = () => false,
): EstadoDeAlmacen {
  let estado = partida;
  for (let paso = 0; paso < 200 && !basta(estado); paso += 1) {
    const accion = motorDeAlmacen.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motorDeAlmacen.reducir(estado, accion));
  }
  return estado;
}

const pedir = (configuracion: ConfiguracionDeAlmacen, ...pedidos: readonly Operacion[]): EstadoDeAlmacen =>
  seguir(iniciar({ ...configuracion, pedidos }));

const hacer = (estado: EstadoDeAlmacen, accion: AccionDeAlmacen): EstadoDeAlmacen =>
  motorDeAlmacen.reducir(estado, accion).estado;

/** Todas las piezas a las que se llega bajando por las partes. */
function todas(estado: EstadoDeAlmacen): readonly string[] {
  const bajar = (id: string): readonly string[] => [
    id,
    ...(motorDeAlmacen.examinar(estado, id)?.partes ?? []).flatMap(bajar),
  ];
  return motorDeAlmacen.piezas(estado).flatMap(bajar);
}

const quieto = iniciar(arbol);
const cambiado = pedir(arbol, pon(20));
const tablas = pedir(lsm, borra(20), pon(35));

describe('qué hay en la mesa', () => {
  it('en el árbol', () => {
    expect(todas(quieto)).toEqual([
      'clientes',
      'cuentas',
      'memoria',
      'cache',
      'disco',
      'registro',
      'datos',
      'pagina-1',
      'pagina-2',
      'pagina-2-clave-10',
      'pagina-2-clave-20',
      'pagina-2-clave-30',
      'pagina-3',
      'pagina-3-clave-40',
      'pagina-3-clave-50',
      'pagina-3-clave-60',
    ]);
  });

  it('en el LSM', () => {
    expect(todas(tablas)).toMatchInlineSnapshot(`
      [
        "clientes",
        "cuentas",
        "memoria",
        "memtable",
        "nueva-20",
        "nueva-35",
        "disco",
        "registro",
        "apunte-7",
        "apunte-8",
        "nivel-0",
        "nivel-1",
        "tabla-3",
        "filtro-3",
        "tabla-3-clave-10",
        "tabla-3-clave-20",
        "tabla-3-clave-30",
        "tabla-4",
        "filtro-4",
        "tabla-4-clave-40",
        "tabla-4-clave-50",
        "tabla-4-clave-60",
        "sueltas",
      ]
    `);
  });

  it.each([
    [
      'en el árbol',
      cambiado,
      [
        'memtable',
        'sueltas',
        'nivel-0',
        'tabla-1',
        'filtro-1',
        'nueva-20',
        'pagina-9',
        'marco-3',
        'apunte-6',
      ],
    ],
    [
      'en el árbol, claves',
      cambiado,
      ['pagina-2-clave-99', 'pagina-1-clave-20', 'marco-3-clave-40', 'tabla-1-clave-10'],
    ],
    [
      'en el LSM',
      tablas,
      ['cache', 'datos', 'pagina-1', 'marco-1', 'nivel-9', 'tabla-99', 'filtro-99', 'nueva-99'],
    ],
    [
      'en el LSM, claves',
      tablas,
      ['nivel-0-clave-10', 'nueva-20-clave-20', 'filtro-1-clave-10', 'tabla-1-clave-99'],
    ],
    [
      'nombres raros',
      cambiado,
      ['otra', 'pagina-', 'pagina-2-clave-', 'xpagina-2', 'pagina-2x', 'apunte-99'],
    ],
  ])('%s, lo que no hay no contesta', (_, estado, ids) => {
    expect(ids.filter((id) => motorDeAlmacen.examinar(estado, id) !== null)).toEqual([]);
  });
});

describe('las páginas del árbol', () => {
  it('una rama y una hoja en el disco', () => {
    expect(ver(quieto, 'pagina-1')).toMatchInlineSnapshot(`
      "pagina-1, dentro de datos
      implementacion | motor-de-almacenamiento | page | sin término
      Página 1: lleva a 2 páginas
      Una página de dentro del árbol. No guarda valores: dice por cuál de sus hijas seguir según la clave.
      # Ocupa: 512 bytes | esté llena o no | ilustracion
      # Lleva los cambios hasta el apunte: 5 | los de después hay que rehacerlos | ilustracion
      -> apunta pagina-2: Por aquí se va a las claves menores que 40.
      -> apunta pagina-3: Por aquí se va a las claves desde la 40."
    `);
    expect(ver(quieto, 'pagina-2')).toMatchInlineSnapshot(`
      "pagina-2, dentro de datos
      implementacion | motor-de-almacenamiento | page | sin término
      Página 2: 10, 20 y 30
      Una hoja del árbol, con las claves en orden y su valor al lado. Se lee y se escribe entera: el disco no sabe cambiar un trozo.
      # Ocupa: 512 bytes | esté llena o no | ilustracion
      # Lleva los cambios hasta el apunte: 5 | los de después hay que rehacerlos | ilustracion
      + pagina-2-clave-10
      + pagina-2-clave-20
      + pagina-2-clave-30"
    `);
    expect(ver(quieto, 'pagina-2-clave-20')).toMatchInlineSnapshot(`
      "pagina-2-clave-20, dentro de pagina-2
      implementacion | motor-de-almacenamiento | sin inglés | sin término
      Clave 20 en la página 2: versión 2
      Es lo último que se ha escrito con esta clave."
    `);
  });

  it('una copia en memoria sin cambios y otra con cambios', () => {
    expect(ver(cambiado, 'marco-1')).toMatchInlineSnapshot(`
      "marco-1, dentro de cache
      implementacion | motor-de-almacenamiento | clean page | sin término
      Página 1 en memoria: sin cambios, lleva a 2 páginas
      Se trajo del disco para no tener que volver a leerla.
      # Lleva los cambios hasta el apunte: 5 | los de después hay que rehacerlos | ilustracion
      -> copia pagina-1: Es igual que la del disco. Se puede soltar sin escribir nada.
      -> apunta marco-2: Por aquí se va a las claves menores que 40."
    `);
    expect(ver(cambiado, 'marco-2')).toMatchInlineSnapshot(`
      "marco-2, dentro de cache
      implementacion | motor-de-almacenamiento | dirty page | pagina-sucia
      Página 2 en memoria: con cambios, 10, 20 y 30
      Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.
      # Lleva los cambios hasta el apunte: 7 | los de después hay que rehacerlos | ilustracion
      + marco-2-clave-10
      + marco-2-clave-20
      + marco-2-clave-30
      -> copia pagina-2: Salió de ahí, pero ha cambiado. Hasta que se escriba, el disco tiene lo viejo."
    `);
    expect(ver(cambiado, 'marco-2-clave-20')).toMatchInlineSnapshot(`
      "marco-2-clave-20, dentro de marco-2
      implementacion | motor-de-almacenamiento | sin inglés | sin término
      Clave 20 en la página 2 de la memoria: versión 7
      Es lo último que se ha escrito con esta clave."
    `);
    expect(ver(pedir(arbol, lee(20)), 'marco-2')).toContain('Página 2 en memoria: sin cambios, 10, 20 y 30');
  });

  it('la del disco, cuando la de memoria es más nueva', () => {
    expect(ver(cambiado, 'pagina-2')).toContain(' La copia que hay en memoria es más nueva.');
    expect(ver(cambiado, 'pagina-2-clave-20')).toMatchInlineSnapshot(`
      "pagina-2-clave-20, dentro de pagina-2
      implementacion | motor-de-almacenamiento | sin inglés | sin término
      Clave 20 en la página 2: versión 2
      Es una versión vieja: la nueva está en memoria o en el registro."
    `);
    expect(ver(cambiado, 'pagina-3')).not.toContain('más nueva');
  });

  it('una página que acaba de nacer todavía no está en el disco', () => {
    const partida = pedir(arbol, pon(11), pon(12));
    expect(motorDeAlmacen.examinar(partida, 'pagina-4')).toBeNull();
    expect(ver(partida, 'marco-4')).toMatchInlineSnapshot(`
      "marco-4, dentro de cache
      implementacion | motor-de-almacenamiento | dirty page | pagina-sucia
      Página 4 en memoria: con cambios, 20 y 30
      Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.
      # Lleva los cambios hasta el apunte: 8 | los de después hay que rehacerlos | ilustracion
      + marco-4-clave-20
      + marco-4-clave-30"
    `);
    expect(ver(partida, 'marco-1')).toMatchInlineSnapshot(`
      "marco-1, dentro de cache
      implementacion | motor-de-almacenamiento | dirty page | pagina-sucia
      Página 1 en memoria: con cambios, lleva a 3 páginas
      Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.
      # Lleva los cambios hasta el apunte: 8 | los de después hay que rehacerlos | ilustracion
      -> copia pagina-1: Salió de ahí, pero ha cambiado. Hasta que se escriba, el disco tiene lo viejo.
      -> apunta marco-2: Por aquí se va a las claves menores que 20.
      -> apunta marco-4: Por aquí se va a las claves desde la 20."
    `);
  });

  it('una que se queda a medio escribir', () => {
    const escribiendo = hacer(cambiado, { tipo: 'poner-al-dia' });
    const dos = hacer(pedir(arbol, pon(20), pon(50)), { tipo: 'poner-al-dia' });
    expect(ver(escribiendo, 'pagina-2')).not.toContain('rota');
    expect(ver(hacer(dos, { tipo: 'cortar-la-luz', aMedias: true }), 'pagina-3')).toMatchInlineSnapshot(`
      "pagina-3, dentro de datos
      implementacion | motor-de-almacenamiento | page | sin término
      Página 3: rota
      Se fue la luz mientras se escribía. Una mitad es nueva y la otra es vieja, la suma de comprobación no cuadra y no se puede usar nada de ella.
      # Ocupa: 512 bytes | esté llena o no | ilustracion"
    `);
  });

  it('las hojas con muchas claves dicen solo las dos puntas', () => {
    const anchas = { ...arbol, medidas: { ...MEDIDAS, pagina: 2048 } };
    const con = (cuantas: number): string =>
      ver(
        iniciar({ ...anchas, previas: Array.from({ length: cuantas }, (_, orden) => orden + 1) }),
        'pagina-1',
      );
    expect(con(8)).toContain('Página 1: 1, 2, 3, 4, 5, 6, 7 y 8\n');
    expect(con(9)).toContain('Página 1: 9 claves, de la 1 a la 9\n');
    expect(con(0)).toContain('Página 1: vacía\n');
  });
});

describe('el registro', () => {
  it('vacío, con la página entera y solo con el cambio', () => {
    const dos = pedir(arbol, pon(20), pon(30));
    expect(ver(quieto, 'registro')).toMatchInlineSnapshot(`
      "registro, dentro de disco
      implementacion | registro-y-recuperacion | write-ahead log | registro-de-escritura-anticipada
      Registro: 0 apuntes
      Está vacío: todo lo que decía está ya en su sitio."
    `);
    expect(ver(dos, 'registro')).toMatchInlineSnapshot(`
      "registro, dentro de disco
      implementacion | registro-y-recuperacion | write-ahead log | registro-de-escritura-anticipada
      Registro: 2 apuntes
      Se escribe siempre por el final, un apunte detrás de otro. Después de un corte se lee entero para rehacer lo que se perdió de la memoria.
      + apunte-7
      + apunte-8"
    `);
    expect(ver(dos, 'apunte-7')).toMatchInlineSnapshot(`
      "apunte-7, dentro de registro
      implementacion | registro-y-recuperacion | log record | sin término
      Apunte 7: clave 20, versión 7
      Lleva la página entera y no solo el cambio. Si la página se queda a medio escribir en su sitio, se puede recuperar desde aquí.
      # Ocupa: 536 bytes |  | ilustracion"
    `);
    expect(ver(dos, 'apunte-8')).toMatchInlineSnapshot(`
      "apunte-8, dentro de registro
      implementacion | registro-y-recuperacion | log record | sin término
      Apunte 8: clave 30, versión 8
      Dice qué se cambió. Cuando el cliente recibe su respuesta, esto ya está en el disco.
      # Ocupa: 124 bytes |  | ilustracion"
    `);
  });

  it('con las páginas de una división', () => {
    const partida = pedir(arbol, pon(11), pon(12));
    expect(ver(partida, 'apunte-8')).toMatchInlineSnapshot(`
      "apunte-8, dentro de registro
      implementacion | registro-y-recuperacion | log record | sin término
      Apunte 8: clave 12, versión 8
      Lleva las 3 páginas enteras y no solo el cambio. Si alguna se queda a medio escribir en su sitio, se puede recuperar desde aquí.
      # Ocupa: 1560 bytes |  | ilustracion"
    `);
  });

  it('en el LSM, con una lápida', () => {
    expect(ver(tablas, 'apunte-7')).toMatchInlineSnapshot(`
      "apunte-7, dentro de registro
      implementacion | registro-y-recuperacion | log record | sin término
      Apunte 7: clave 20, lápida, versión 7
      Dice qué se cambió. Cuando el cliente recibe su respuesta, esto ya está en el disco.
      # Ocupa: 116 bytes |  | ilustracion"
    `);
  });
});

describe('las tablas del LSM', () => {
  it('los niveles', () => {
    expect(ver(tablas, 'nivel-0')).toMatchInlineSnapshot(`
      "nivel-0, dentro de disco
      implementacion | arboles-lsm | level 0 | sin término
      Nivel 0: 0 de 2 tablas
      Sus tablas se pisan, así que hay que mirar en todas, de la más nueva a la más antigua. Cuando junta 2, se funden y bajan."
    `);
    expect(ver(tablas, 'nivel-1')).toMatchInlineSnapshot(`
      "nivel-1, dentro de disco
      implementacion | arboles-lsm | level 1 | sin término
      Nivel 1: 2 de 2 tablas
      Sus tablas no se pisan, así que para cada clave solo hay que mirar en una. Cuando pasa de las que caben, baja la que guarda la escritura más antigua.
      + tabla-3
      + tabla-4"
    `);
    const porTamanos = pedir({ ...lsm, forma: { ...FORMA, politica: 'tamanos', razon: 4 } });
    expect(ver(porTamanos, 'nivel-0')).toMatchInlineSnapshot(`
      "nivel-0, dentro de disco
      implementacion | arboles-lsm | level 0 | sin término
      Nivel 0: 2 de 4 tablas
      Sus tablas se pisan, así que hay que mirar en todas, de la más nueva a la más antigua. Cuando junta 4, se funden y bajan.
      + tabla-2
      + tabla-1"
    `);
  });

  it('una tabla con su filtro y sus claves', () => {
    const abajo = pedir(lsm, borra(20), pon(35), pon(36));
    const conLapida = motorDeAlmacen.examinar(abajo, 'nivel-0')?.partes[0] ?? '';
    expect(ver(abajo, conLapida)).toMatchInlineSnapshot(`
      "tabla-5, dentro de nivel-0
      implementacion | arboles-lsm | SSTable | sstable
      Tabla 5: 20, 35 y 36
      Un archivo ordenado que no cambia nunca. Va de la clave 20 a la 36. Para cambiar algo de lo que dice se escribe una versión más nueva en otra tabla.
      # Ocupa: 512 bytes | 1 página | ilustracion
      # Lápidas: 1 |  | ilustracion
      + filtro-5
      + tabla-5-clave-20
      + tabla-5-clave-35
      + tabla-5-clave-36"
    `);
    expect(ver(abajo, `${conLapida}-clave-20`)).toMatchInlineSnapshot(`
      "tabla-5-clave-20, dentro de tabla-5
      implementacion | arboles-lsm | tombstone | entrada-de-borrado
      Clave 20 en la tabla 5: lápida, versión 7
      Una lápida: dice que la clave se borró. Tapa las versiones que queden más abajo, y no se puede quitar hasta que no quede ninguna."
    `);
    expect(ver(abajo, `${conLapida}-clave-35`)).toMatchInlineSnapshot(`
      "tabla-5-clave-35, dentro de tabla-5
      implementacion | arboles-lsm | sin inglés | sin término
      Clave 35 en la tabla 5: versión 8
      Es la que vale: por encima no hay otra más nueva."
    `);
    expect(ver(abajo, conLapida.replace('tabla', 'filtro'))).toMatchInlineSnapshot(`
      "filtro-5, dentro de tabla-5
      implementacion | arboles-lsm | Bloom filter | filtro-de-bloom
      Filtro de la tabla 5: 16 de 30 bits encendidos
      Cada clave de la tabla encendió 7 bits. Si al buscar una hay alguno apagado, seguro que no está y no se lee nada. Si están todos encendidos, casi siempre está, pero hay que mirarlo."
    `);
    const [vieja] = todas(abajo).filter((id) => id.endsWith('-clave-20') && !id.startsWith(conLapida));
    expect(ver(abajo, vieja ?? '')).toMatchInlineSnapshot(`
      "tabla-3-clave-20, dentro de tabla-3
      implementacion | arboles-lsm | sin inglés | sin término
      Clave 20 en la tabla 3: versión 2
      Ya no vale, porque hay otra más nueva por encima. Ocupa sitio hasta que una fusión la quite."
    `);
  });

  it('sin filtros no hay filtro que mirar', () => {
    const estado = iniciar({ ...lsm, forma: { ...FORMA, bitsPorClave: 0 } });
    expect(todas(estado).filter((id) => id.startsWith('filtro'))).toEqual([]);
    expect(ver(estado, 'filtro-1')).toBe('no existe');
  });

  it('las escrituras nuevas', () => {
    expect(ver(tablas, 'memtable')).toMatchInlineSnapshot(`
      "memtable, dentro de memoria
      implementacion | arboles-lsm | memtable | memtable
      Escrituras nuevas: 2 de 3
      Lo último que se ha escrito, en orden de clave. Cuando se llena, va entero a una tabla del nivel 0.
      + nueva-20
      + nueva-35"
    `);
    expect(ver(tablas, 'nueva-20')).toMatchInlineSnapshot(`
      "nueva-20, dentro de memtable
      implementacion | arboles-lsm | tombstone | entrada-de-borrado
      Clave 20 en memoria: lápida, versión 7
      Una lápida: dice que la clave se borró. Tapa las versiones que queden más abajo, y no se puede quitar hasta que no quede ninguna."
    `);
    expect(ver(tablas, 'nueva-35')).toMatchInlineSnapshot(`
      "nueva-35, dentro de memtable
      implementacion | arboles-lsm | sin inglés | sin término
      Clave 35 en memoria: versión 8
      Es la que vale: por encima no hay otra más nueva."
    `);
  });

  it('una tabla escrita que todavía no vale', () => {
    const aMedias = seguir(iniciar({ ...lsm, pedidos: [pon(35), pon(36), pon(37)] }), (estado) =>
      ver(estado, 'sueltas').includes('+ '),
    );
    expect(ver(aMedias, 'sueltas')).toMatchInlineSnapshot(`
      "sueltas, dentro de disco
      implementacion | arboles-lsm | obsolete files | sin término
      Tablas que no están en la lista: 5
      Las que se acaban de escribir y todavía no valen, y las que ya no valen y todavía no se han borrado. Una lista aparte, el manifiesto, dice cuáles cuentan.
      + tabla-5"
    `);
    const [suelta = ''] = motorDeAlmacen.examinar(aMedias, 'sueltas')?.partes ?? [];
    expect(ver(aMedias, suelta)).toMatchInlineSnapshot(`
      "tabla-5, dentro de sueltas
      implementacion | arboles-lsm | SSTable | sstable
      Tabla 5: 35, 36 y 37
      Está escrita, pero la lista de tablas que valen no la nombra. Si se va la luz ahora, al volver se borra.
      # Ocupa: 512 bytes | 1 página | ilustracion
      + filtro-5
      + tabla-5-clave-35
      + tabla-5-clave-36
      + tabla-5-clave-37"
    `);
    expect(ver(tablas, 'sueltas')).toContain('Tablas que no están en la lista: ninguna\n');
  });
});

describe('lo de primer nivel', () => {
  it('la memoria y lo que guarda, con luz y sin ella', () => {
    expect(ver(quieto, 'memoria')).toMatchInlineSnapshot(`
      "memoria, dentro de nada
      implementacion | motor-de-almacenamiento | RAM | sin término
      Memoria: encendida
      Es rápida y se borra cuando se va la luz.
      + cache"
    `);
    expect(ver(cambiado, 'cache')).toMatchInlineSnapshot(`
      "cache, dentro de memoria
      implementacion | motor-de-almacenamiento | buffer pool | buffer-pool
      Páginas en memoria: 2, y caben 4
      Copias de las páginas que se han usado hace poco. Todo se lee y se cambia aquí. Cuando no caben más, sale la que lleva más tiempo sin usarse, y si tiene cambios hay que escribirla antes.
      + marco-1
      + marco-2"
    `);
    expect(motorDeAlmacen.examinar(tablas, 'memoria')?.partes).toEqual(['memtable']);
    const corte: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: false };
    expect(ver(hacer(quieto, corte), 'memoria')).toMatchInlineSnapshot(`
      "memoria, dentro de nada
      implementacion | motor-de-almacenamiento | RAM | sin término
      Memoria: apagada
      No hay luz: todo lo que tenía se ha borrado."
    `);
    expect(ver(hacer(cambiado, corte), 'cache')).toBe('no existe');
    expect(ver(hacer(tablas, corte), 'memtable')).toBe('no existe');
    expect(ver(hacer(tablas, corte), 'nueva-20')).toBe('no existe');
  });

  it('el disco', () => {
    expect(ver(quieto, 'disco')).toMatchInlineSnapshot(`
      "disco, dentro de nada
      implementacion | motor-de-almacenamiento | disk | sin término
      Disco: 1536 bytes
      Lo que hay aquí sigue estando cuando se va la luz. Se lee y se escribe por páginas enteras.
      + registro
      + datos"
    `);
    expect(ver(tablas, 'disco')).toMatchInlineSnapshot(`
      "disco, dentro de nada
      implementacion | motor-de-almacenamiento | disk | sin término
      Disco: 1264 bytes
      Lo que hay aquí sigue estando cuando se va la luz. Se lee y se escribe por páginas enteras.
      + registro
      + nivel-0
      + nivel-1
      + sueltas"
    `);
  });

  it('las páginas del árbol, con una sola y con varias', () => {
    expect(ver(quieto, 'datos')).toMatchInlineSnapshot(`
      "datos, dentro de disco
      implementacion | motor-de-almacenamiento | B+-tree | sin término
      Páginas del árbol: 3 páginas
      La página 1 es la raíz. Desde ella se llega a cualquier clave bajando por las demás.
      + pagina-1
      + pagina-2
      + pagina-3"
    `);
    const una = iniciar({ ...arbol, previas: [10] });
    expect(ver(una, 'datos')).toContain('La página 1 es la raíz, y de momento cabe todo en ella.');
    expect(ver(hacer(una, { tipo: 'cortar-la-luz', aMedias: false }), 'datos')).toContain(
      'La página 1 es la raíz.\n',
    );
  });

  it('las tres cuentas', () => {
    expect(ver(pedir(arbol, pon(20), lee(40)), 'cuentas')).toMatchInlineSnapshot(`
      "cuentas, dentro de nada
      implementacion | motor-de-almacenamiento | sin inglés | sin término
      Las tres cuentas: 5,4 al escribir, 1,0 al leer, 3,5 de sitio
      Lo que cuesta en el disco cada cosa que pide un cliente: bytes escritos por cada byte suyo, páginas leídas por cada consulta y bytes ocupados por cada byte que vale.
      # Han escrito los clientes: 100 bytes |  | ilustracion
      # Escrito en el registro: 536 bytes |  | ilustracion
      # Escrito en los datos: 0 bytes |  | ilustracion
      # Leído antes de poder escribir: 2 páginas |  | ilustracion
      # Leído para contestar: 1 página | 1 consulta | ilustracion
      # Ocupado: 2072 bytes | 600 bytes útiles | ilustracion"
    `);
  });

  it('los clientes, bien y mal contestados', () => {
    expect(ver(iniciar({ ...arbol, pedidos: [pon(1), pon(2)] }), 'clientes')).toMatchInlineSnapshot(`
      "clientes, dentro de nada
      implementacion | registro-y-recuperacion | clients | sin término
      Los clientes: 6 claves guardadas, 2 peticiones esperando
      Lo que se les ha confirmado ya no se puede perder, aunque se vaya la luz."
    `);
    expect(ver(pedir(arbol, borra(20)), 'clientes')).toContain('5 claves guardadas, 0 peticiones esperando');
    const equivocada: EstadoDeAlmacen = { ...quieto, equivocadas: [{ clave: 20, version: 2, debia: null }] };
    expect(ver(equivocada, 'clientes')).toContain('Han recibido 1 respuesta equivocada.');
  });
});
