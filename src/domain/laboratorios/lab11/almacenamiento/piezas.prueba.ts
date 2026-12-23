import { describe, expect, it } from 'vitest';
import { enRenglones } from '../_pruebas/pieza.ts';
import type { Medidas, Operacion } from './comun.ts';
import { escenariosDeAlmacen } from './escenarios.ts';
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
      # Lleva los cambios hasta el apunte: 5 | tras un corte se rehacen los de después | ilustracion
      -> apunta pagina-2: Por aquí se va a las claves menores que 40.
      -> apunta pagina-3: Por aquí se va a las claves desde la 40."
    `);
    expect(ver(quieto, 'pagina-2')).toMatchInlineSnapshot(`
      "pagina-2, dentro de datos
      implementacion | motor-de-almacenamiento | page | sin término
      Página 2: 10, 20 y 30
      Una hoja del árbol, con las claves en orden y su valor al lado. Se lee y se escribe entera: el disco no sabe cambiar un trozo.
      # Ocupa: 512 bytes | esté llena o no | ilustracion
      # Lleva los cambios hasta el apunte: 5 | tras un corte se rehacen los de después | ilustracion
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
      Se guarda aquí para no tener que volver a leerla del disco.
      # Lleva los cambios hasta el apunte: 5 | tras un corte se rehacen los de después | ilustracion
      -> copia pagina-1: Es igual que la del disco. Se puede soltar sin escribir nada.
      -> apunta marco-2: Por aquí se va a las claves menores que 40."
    `);
    expect(ver(cambiado, 'marco-2')).toMatchInlineSnapshot(`
      "marco-2, dentro de cache
      implementacion | motor-de-almacenamiento | dirty page | pagina-sucia
      Página 2 en memoria: con cambios, 10, 20 y 30
      Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.
      # Lleva los cambios hasta el apunte: 7 | tras un corte se rehacen los de después | ilustracion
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
      Es una versión vieja: la nueva está en memoria."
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
      # Lleva los cambios hasta el apunte: 8 | tras un corte se rehacen los de después | ilustracion
      + marco-4-clave-20
      + marco-4-clave-30"
    `);
    expect(ver(partida, 'marco-1')).toMatchInlineSnapshot(`
      "marco-1, dentro de cache
      implementacion | motor-de-almacenamiento | dirty page | pagina-sucia
      Página 1 en memoria: con cambios, lleva a 3 páginas
      Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.
      # Lleva los cambios hasta el apunte: 8 | tras un corte se rehacen los de después | ilustracion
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
      Se fue la luz mientras se escribía y solo llegó una parte. La suma de comprobación no cuadra, y no se puede usar nada de ella.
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
      Está vacío: no hay nada que rehacer."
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
      Sus tablas se pueden pisar, así que hay que mirar en todas, de la más nueva a la más antigua. Cuando junta 2, se funden y bajan."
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
      Sus tablas se pueden pisar, así que hay que mirar en todas, de la más nueva a la más antigua. Cuando junta 4, se funden y bajan.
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
      Una lápida: dice que la clave se borró. Tapa las versiones que queden más abajo. Si se quita antes que ellas, la clave vuelve."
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
      Cada clave de la tabla encendió 7 bits. Si al buscar una hay alguno apagado, seguro que no está y no se lee nada. Si están todos encendidos, puede que esté o puede que no, y hay que leer la página para saberlo."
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
      Una lápida: dice que la clave se borró. Tapa las versiones que queden más abajo. Si se quita antes que ellas, la clave vuelve."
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

describe('lo que dice cada ficha según lo que haya pasado', () => {
  const corte: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: false };
  const encender: AccionDeAlmacen = { tipo: 'encender' };
  const alDia: AccionDeAlmacen = { tipo: 'poner-al-dia' };
  const escribir = (pagina: number): AccionDeAlmacen => ({ tipo: 'escribir-pagina', pagina });
  const dice = (estado: EstadoDeAlmacen, id: string): string =>
    motorDeAlmacen.examinar(estado, id)?.explicacion ?? 'no existe';
  /** Sigue hasta que el cambio está en memoria y falta apuntarlo. */
  const sinApuntar = (cambios: Partial<ConfiguracionDeAlmacen>): EstadoDeAlmacen =>
    seguir(iniciar({ ...arbol, ...cambios }), ({ tarea }) => tarea?.tipo === 'confirma');

  it('un cambio que todavía no se ha apuntado', () => {
    const estado = sinApuntar({ pedidos: [pon(20)] });
    expect(dice(estado, 'marco-2')).toBe(
      'Tiene cambios que todavía no están en ningún disco. Si se va la luz ahora, se pierden, pero todavía no se le ha contestado a nadie.',
    );
    expect(dice(estado, 'registro')).toBe(
      'Está vacío. El último cambio está solo en memoria, y falta apuntarlo.',
    );
    expect(dice(estado, 'marco-2-clave-20')).toBe(
      'Es lo último que se ha escrito con esta clave, y a quien lo pidió no se le ha contestado.',
    );
    expect(dice(estado, 'pagina-2-clave-20')).toBe('Es una versión vieja: la nueva está en memoria.');
    expect(dice(estado, 'marco-2-clave-10')).toBe('Es lo último que se ha escrito con esta clave.');
    expect(dice(sinApuntar({ pedidos: [pon(25)] }), 'marco-2-clave-25')).toContain('no se le ha contestado');
    expect(dice(sinApuntar({ pedidos: [borra(20)] }), 'pagina-2-clave-20')).toBe(
      'En memoria ya se ha quitado, pero al disco no ha llegado nada de eso.',
    );
  });

  it('si se contesta sin apuntar, lo dicen la página, el registro y los clientes', () => {
    const estado = pedir({ ...arbol, quitadas: ['apuntar-antes-de-contestar'] }, pon(20));
    expect(dice(estado, 'marco-2')).toBe(
      'Tiene cambios que todavía no están en ningún disco. Si se va la luz ahora, se pierden, y a los clientes ya se les ha dicho que estaban guardados.',
    );
    expect(dice(estado, 'registro')).toBe(
      'Está vacío. A los clientes se les contesta sin apuntar nada aquí, y lo que se borre de la memoria no se podrá rehacer.',
    );
    expect(dice(estado, 'clientes')).toBe(
      'Se les contesta sin haber apuntado nada en el disco. Si se va la luz, lo último que se les confirmó se puede perder.',
    );
    const vuelve = hacer(hacer(estado, corte), encender);
    expect(dice(vuelve, 'clientes')).toBe('Se ha perdido lo último que se les confirmó de la clave 20.');
    expect(dice(vuelve, 'pagina-2-clave-20')).toBe(
      'Es una versión vieja, pero no hay otra: lo último que se confirmó se ha perdido.',
    );
    // Escribir la página obliga a apuntar antes, también sin esta regla.
    const dos = pedir({ ...arbol, quitadas: ['apuntar-antes-de-contestar'] }, pon(20), pon(30));
    expect(dice(hacer(dos, escribir(2)), 'apunte-8')).toBe(
      'Dice qué se cambió. Sin su regla, al cliente se le contesta sin esperar a que esto llegue al disco.',
    );
  });

  it('con la luz apagada, lo que falta está en el registro', () => {
    const apagado = hacer(cambiado, corte);
    expect(dice(apagado, 'pagina-2-clave-20')).toBe(
      'Es una versión vieja: lo último está en el registro y falta rehacerlo.',
    );
    expect(dice(hacer(apagado, encender), 'pagina-2-clave-20')).toContain('falta rehacerlo');
    expect(dice(seguir(apagado), 'pagina-2-clave-20')).toBe(
      'Es una versión vieja: la nueva está en memoria.',
    );
    const borrada = pedir(arbol, borra(20));
    expect(dice(borrada, 'pagina-2-clave-20')).toBe(
      'Es una versión vieja: la clave se ha borrado, y el disco todavía la tiene.',
    );
  });

  it('una página rota, antes y después de rehacerla', () => {
    const aMedias: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: true };
    const romper = (quitadas: ConfiguracionDeAlmacen['quitadas']): EstadoDeAlmacen =>
      hacer(hacer(pedir({ ...arbol, quitadas }, pon(20), pon(50)), alDia), aMedias);
    expect(dice(romper([]), 'pagina-3')).not.toContain('La de memoria');
    const sana = seguir(romper([]));
    expect(dice(sana, 'pagina-3')).toContain(' La de memoria ya se ha rehecho con la copia del registro.');
    expect(motorDeAlmacen.examinar(sana, 'marco-3')?.relaciones[0]?.explicacion).toBe(
      'La del disco está rota. Cuando se escriba esta, volverá a estar entera.',
    );
    const perdida = seguir(
      hacer(seguir(romper(['guardar-la-pagina-entera'])), { tipo: 'pedir', operacion: lee(50) }),
    );
    expect(motorDeAlmacen.examinar(perdida, 'marco-3')?.relaciones[0]?.explicacion).toBe(
      'La del disco está rota, y de ella no se ha podido leer ninguna clave.',
    );
    expect(dice(perdida, 'clientes')).toBe(
      'Se ha perdido lo último que se les confirmó de las claves 40, 50 y 60. Han recibido 1 respuesta equivocada.',
    );
    // Lo que se escriba en ella tampoco se podría rehacer: el registro solo guarda el cambio.
    const otraVez = seguir(hacer(perdida, { tipo: 'pedir', operacion: pon(50) }));
    expect(dice(otraVez, 'pagina-3')).toContain(
      ' La de memoria empezó vacía, porque no había ninguna copia entera.',
    );
    expect(dice(otraVez, 'marco-3')).toBe(
      'Sus cambios están en el registro, pero la página del disco está rota y no hay ninguna copia entera. Si se va la luz, no habrá dónde rehacerlos.',
    );
  });

  it('lo que se pierde se cuenta si son muchas claves', () => {
    const previas = Array.from({ length: 12 }, (_, orden) => orden + 1);
    const anchas = { ...arbol, previas, medidas: { ...MEDIDAS, pagina: 2048 } };
    const estado = iniciar(anchas);
    if (estado.datos.clase === 'lsm') throw new Error('Se esperaba un árbol');
    const rota: EstadoDeAlmacen = { ...estado, datos: { ...estado.datos, disco: { 1: null } } };
    expect(dice(rota, 'clientes')).toBe('Se ha perdido lo último que se les confirmó de 12 claves.');
  });

  it('cada regla quitada dice qué se arriesga, y solo en el motor que la usa', () => {
    const conReglas = (
      base: ConfiguracionDeAlmacen,
      ...quitadas: ConfiguracionDeAlmacen['quitadas']
    ): string => dice(iniciar({ ...base, quitadas }), 'clientes');
    const nadaQuePerder = 'Lo que se les ha confirmado ya no se puede perder, aunque se vaya la luz.';
    expect(conReglas(arbol, 'apuntar-antes-de-escribir-la-pagina')).toBe(
      'Una página puede llegar al disco antes que su apunte. Si entonces se va la luz, el número de ese apunte se vuelve a dar, y otro cambio de la misma página puede darse por hecho sin estarlo. Y si la hoja se estaba partiendo, se puede perder la mitad que no llegó.',
    );
    expect(conReglas(arbol, 'guardar-la-pagina-entera')).toBe(
      'Si se va la luz a mitad de escribir una página, se pueden perder todas las claves que tenía.',
    );
    expect(conReglas(lsm, 'estrenar-antes-de-tirar')).toBe(
      'Las tablas viejas se borran antes de que valgan las nuevas. Si se va la luz entre una cosa y otra, se pierde lo que llevaban.',
    );
    expect(conReglas(lsm, 'guardar-las-lapidas')).toBe(
      'Una lápida se puede tirar antes de tiempo, y entonces puede volver lo que estaba borrado.',
    );
    expect(conReglas(arbol, 'estrenar-antes-de-tirar', 'guardar-las-lapidas')).toBe(nadaQuePerder);
    expect(conReglas(lsm, 'apuntar-antes-de-escribir-la-pagina', 'guardar-la-pagina-entera')).toBe(
      nadaQuePerder,
    );
  });

  it('la versión que vuelve cuando la lápida se tira antes de tiempo', () => {
    const escena = escenariosDeAlmacen.find(({ id }) => id === 'borrar-es-escribir');
    if (escena === undefined) throw new Error('Falta la escena');
    const final = seguir(iniciar(escena.configuracion));
    const [suya = ''] = todas(final).filter((id) => id.endsWith('-clave-20'));
    expect(dice(final, suya)).toBe(
      'Ya no tendría que valer, pero nada la tapa: la lápida se tiró. Quien pregunte por la clave la encontrará.',
    );
    expect(dice(final, 'clientes')).toBe(
      'Se había borrado la clave 20, y ha vuelto. Han recibido 1 respuesta equivocada.',
    );
  });

  it('una versión que se queda sin tapar porque la nueva se perdió', () => {
    const sin = pedir({ ...lsm, quitadas: ['apuntar-antes-de-contestar'] }, pon(20));
    expect(dice(sin, 'registro')).toContain(
      'Está vacío. A los clientes se les contesta sin apuntar nada aquí',
    );
    const vuelve = hacer(hacer(sin, corte), encender);
    const [suya = ''] = todas(vuelve).filter((id) => id.endsWith('-clave-20'));
    expect(dice(vuelve, suya)).toBe(
      'Ya no tendría que valer, pero nada la tapa: la versión más nueva se ha perdido.',
    );
    const apagado = hacer(pedir(lsm, pon(20)), corte);
    expect(dice(apagado, suya)).toBe('Ya no vale: hay otra más nueva en el registro, sin leer todavía.');
  });

  it('las tablas que se borran antes de que valgan las nuevas', () => {
    const quitadas = ['estrenar-antes-de-tirar'] as const;
    const enElAire = seguir(
      iniciar({ ...lsm, quitadas, previas: [10, 20, 30], pedidos: [pon(15), pon(25), pon(35)] }),
      ({ tarea }) => tarea?.tipo === 'obra' && tarea.hecho === 'tiradas',
    );
    expect(dice(enElAire, 'clientes')).toBe(
      'Lo último que se les confirmó de las claves 10, 15, 20, 25, 30 y 35 solo está en tablas que todavía no valen. Si se va la luz ahora, se pierde.',
    );
    expect(motorDeAlmacen.examinar(enElAire, 'nivel-0')?.partes).toEqual([]);
    const [suelta = ''] = motorDeAlmacen.examinar(enElAire, 'sueltas')?.partes ?? [];
    const [, clave = ''] = motorDeAlmacen.examinar(enElAire, suelta)?.partes ?? [];
    expect(dice(enElAire, clave)).toBe('Su tabla no está en la lista de las que valen, y nadie la lee.');
    expect(dice(seguir(enElAire), 'clientes')).toContain('Las tablas viejas se borran antes');
    expect(dice(hacer(hacer(enElAire, corte), encender), 'clientes')).toBe(
      'Se ha perdido lo último que se les confirmó de las claves 10, 15, 20, 25, 30 y 35.',
    );
  });

  it('el registro, cuando una página del disco lleva un apunte que él no tiene', () => {
    const quitadas = ['apuntar-antes-de-escribir-la-pagina'] as const;
    const enMemoria = sinApuntar({ quitadas, pedidos: [pon(20)] });
    const adelantada = hacer(enMemoria, escribir(2));
    expect(dice(adelantada, 'registro')).toBe(
      'Está vacío, y no sabe nada del apunte 7, que ya lleva la página 2.',
    );
    const vuelve = hacer(hacer(adelantada, corte), encender);
    expect(dice(vuelve, 'registro')).toBe(
      'Está vacío, y no sabe nada del apunte 7, que ya lleva la página 2.',
    );
    // El número se vuelve a dar, y entonces ya no se nota.
    expect(dice(pedir({ ...arbol, quitadas }, pon(20)), 'registro')).not.toContain('no sabe nada');
    const segundo = sinApuntar({ quitadas, previas: [10, 20, 30], pedidos: [pon(40), pon(50)] });
    const partida = seguir(
      segundo,
      ({ tarea, datos }) => tarea?.tipo === 'confirma' && datos.registro.length === 1,
    );
    const dos = hacer(hacer(partida, escribir(2)), escribir(3));
    expect(dice(dos, 'registro')).toBe(
      'Se escribe siempre por el final, un apunte detrás de otro. Después de un corte se lee entero para rehacer lo que se perdió de la memoria. Ahora no sabe nada del apunte 5, que ya llevan las páginas 2 y 3.',
    );
    expect(dice(hacer(sinApuntar({ pedidos: [pon(20)] }), escribir(2)), 'registro')).not.toContain('no sabe');
  });

  it('una clave que ha cambiado de página al partirse la suya', () => {
    const partida = hacer(pedir(arbol, pon(11), pon(12), pon(30)), escribir(4));
    expect(dice(partida, 'pagina-2-clave-30')).toBe('Es una versión vieja: la nueva está en la página 4.');
    expect(dice(partida, 'pagina-2-clave-20')).toBe('Es lo último que se ha escrito con esta clave.');
  });

  it('un borrado que ya se ha rehecho, aunque queden otros apuntes por leer', () => {
    const apagado = hacer(pedir(arbol, borra(20), pon(50)), corte);
    const uno = hacer(hacer(apagado, encender), { tipo: 'seguir' });
    expect(uno.tarea).toEqual({ tipo: 'recupera', apuntes: 1 });
    expect(dice(uno, 'pagina-2-clave-20')).toBe(
      'Es una versión vieja: la clave se ha borrado, y el disco todavía la tiene.',
    );
    expect(dice(uno, 'pagina-3-clave-50')).toContain('falta rehacerlo');
  });

  it('una clave que ya se ha rehecho en memoria, aunque la raíz siga rota', () => {
    const rehecho = hacer(hacer(hacer(pedir(arbol, pon(20), pon(50)), corte), encender), { tipo: 'seguir' });
    if (rehecho.datos.clase === 'lsm') throw new Error('Tenía que ser un árbol');
    expect(rehecho.tarea).toEqual({ tipo: 'recupera', apuntes: 1 });
    const { cache, disco } = rehecho.datos;
    const sinRaiz: EstadoDeAlmacen = {
      ...rehecho,
      datos: {
        ...rehecho.datos,
        cache: cache.filter(({ pagina }) => pagina.id !== 1),
        disco: { ...disco, 1: null },
      },
    };
    expect(dice(sinRaiz, 'pagina-2-clave-20')).toBe('Es una versión vieja: la nueva está en memoria.');
  });

  it('en cuanto la lápida sale de la lista, la clave ya ha vuelto', () => {
    const escena = escenariosDeAlmacen.find(({ id }) => id === 'borrar-es-escribir');
    if (escena === undefined) throw new Error('Falta la escena');
    const sinTirar = seguir(
      iniciar(escena.configuracion),
      (estado) =>
        estado.tarea?.tipo === 'obra' &&
        estado.tarea.hecho === 'estrenadas' &&
        dice(estado, 'clientes').includes('20'),
    );
    expect(motorDeAlmacen.examinar(sinTirar, 'sueltas')?.partes).not.toEqual([]);
    expect(dice(sinTirar, 'clientes')).toBe('Se había borrado la clave 20, y ha vuelto.');
  });

  it('un registro vacío no dice que lo suyo esté a salvo', () => {
    const escena = escenariosDeAlmacen.find(({ id }) => id === 'media-pagina');
    if (escena === undefined) throw new Error('Falta la escena');
    const final = seguir(iniciar(escena.configuracion));
    expect(dice(final, 'registro')).toBe('Está vacío: no hay nada que rehacer.');
    expect(dice(final, 'clientes')).toContain('Se ha perdido lo último que se les confirmó');
  });

  it('la memoria del árbol, si se ha pasado de lo que cabe', () => {
    const llena = pedir({ ...arbol, marcos: 2 }, pon(11), pon(12));
    expect(dice(llena, 'cache')).toContain(' Ahora hay de más: saldrán al ir a leer otra.');
    expect(dice(cambiado, 'cache')).not.toContain('de más');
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
      Lo que hay aquí sigue estando cuando se va la luz. Las páginas se leen y se escriben enteras, y al registro se le va añadiendo por el final.
      + registro
      + datos"
    `);
    expect(ver(tablas, 'disco')).toMatchInlineSnapshot(`
      "disco, dentro de nada
      implementacion | motor-de-almacenamiento | disk | sin término
      Disco: 1264 bytes
      Lo que hay aquí sigue estando cuando se va la luz. Las tablas se leen y se escriben por páginas enteras, y al registro se le va añadiendo por el final.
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
