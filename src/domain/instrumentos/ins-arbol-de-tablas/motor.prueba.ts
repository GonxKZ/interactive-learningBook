import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { PAGINAS, tablaDe, tablasPara } from './arbol.ts';
import { escenas } from './escenas.ts';
import { mesaDelArbol } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

const X = 0x555555558;
const inicial = motor.iniciar({ guion: [] });

function hacer(
  acciones: readonly Accion[],
  desde: Estado = inicial,
): { estado: Estado; sucesos: readonly Suceso[] } {
  let estado = desde;
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos };
}

const SEGUIR: Accion = { tipo: 'seguir' };
const poner = (pagina: number): Accion[] => [{ tipo: 'poner', pagina }, SEGUIR, SEGUIR, SEGUIR, SEGUIR];
const texto = (sucesos: readonly Suceso[]): string =>
  sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');

/** Las piezas que se señalan al contar lo que ha pasado. */
const senala = (acciones: readonly Accion[], desde: Estado = inicial): readonly string[] =>
  hacer(acciones, desde).sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? []);

describe('lo que señala cada paso', () => {
  const [PDPT, PD, PT] = [2, 1, 0].map((piso) => {
    const { cual } = tablasPara([X]).find((tabla) => tabla.piso === piso) ?? { cual: -1 };
    return `tabla-${piso}-${cual}`;
  });
  const pedir: Accion = { tipo: 'poner', pagina: X };

  it('al crear una tabla, la línea que lleva a ella, la tabla y lo que cuesta', () => {
    const entra = (...pisos: readonly number[]): readonly string[] => [
      'la-que-entra',
      ...pisos.map((piso) => `la-que-entra/numero-${piso}`),
    ];
    expect(senala([pedir])).toEqual(entra(3, 2, 1, 0));
    expect(senala([pedir, SEGUIR])).toEqual([...entra(3, 2), 'tabla-3-0/linea-170', PDPT, 'cuentas']);
    expect(senala([pedir, SEGUIR, SEGUIR])).toEqual([
      ...entra(2, 1),
      `${PDPT ?? ''}/linea-341`,
      PD,
      'cuentas',
    ]);
    expect(senala([pedir, SEGUIR, SEGUIR, SEGUIR])).toEqual([
      ...entra(1, 0),
      `${PD ?? ''}/linea-170`,
      PT,
      'cuentas',
    ]);
    expect(senala(poner(X))).toEqual([`${PT ?? ''}/linea-344`, `pagina-${X}`, 'cuentas']);
  });

  it('si la tabla ya estaba, no cuesta nada', () => {
    const { estado } = hacer(poner(X));
    expect(senala([{ tipo: 'poner', pagina: X + 1 }, SEGUIR], estado)).toEqual([
      'la-que-entra',
      'la-que-entra/numero-3',
      'la-que-entra/numero-2',
      'tabla-3-0/linea-170',
      PDPT,
    ]);
  });

  it('en tandas, las páginas juntas y las tablas en las que se apuntan', () => {
    const [seguidas, cruzan, lejos] = [[0, 2, 1], [511, 2, 1], [0, 3, 512]] as const; // prettier-ignore
    const varias = ([desde, cuantas, salto]: readonly [number, number, number]): Accion => ({
      tipo: 'poner-varias',
      desde,
      cuantas,
      salto,
    });
    expect(senala([varias(seguidas)])).toEqual(['tabla-0-0', 'paginas', 'cuentas']);
    expect(senala([varias(cruzan)])).toEqual(['tabla-0-0', 'tabla-0-1', 'paginas', 'cuentas']);
    expect(senala([varias(lejos)])).toEqual(['tabla-0-0', 'tabla-0-1', 'tabla-0-2', 'paginas', 'cuentas']);
    expect(senala([varias([5, 1, 1])])).toEqual(['tabla-0-0', 'pagina-5', 'cuentas']);
    // Con las tablas ya puestas no aparece ninguna, y son ellas las que cambian.
    const { estado } = hacer([varias([0, 5, 128])]);
    expect(senala([varias([1, 6, 103])], estado)).toEqual(['tabla-0-0', 'tabla-0-1', 'paginas', 'cuentas']);
  });

  it('al quitar, la que se va, y si no se puede, la que lo impide', () => {
    const tanda: Accion = { tipo: 'poner-varias', desde: 5, cuantas: 3, salto: 2 };
    const puestas = hacer([tanda]).estado;
    expect(senala([{ tipo: 'quitar', pagina: 7 }], puestas)).toEqual(['pagina-7', 'cuentas']);
    expect(senala([{ tipo: 'quitar', pagina: 7 }])).toEqual([]);
    expect(senala([{ tipo: 'poner', pagina: 9 }], puestas)).toEqual(['pagina-9']);
  });
});

describe('poner una página', () => {
  it('empieza con la primera tabla y ninguna página', () => {
    expect(inicial).toEqual({ paginas: [], tablas: [{ piso: 3, cual: 0 }], tarea: null, guion: [] });
  });

  it('baja de tabla en tabla y crea las tres que faltan, una en cada paso', () => {
    let estado = hacer([{ tipo: 'poner', pagina: X }]).estado;
    expect(estado.tarea).toEqual({ pagina: X, piso: 3, nuevas: 0 });
    const pisos: number[] = [];
    for (const nuevo of [2, 1, 0] as const) {
      const paso = motor.reducir(estado, SEGUIR);
      expect(paso.sucesos).toEqual([{ tipo: 'crea', pagina: X, tabla: tablaDe(X, nuevo) }]);
      pisos.push(paso.estado.tablas.length);
      estado = paso.estado;
    }
    expect(pisos).toEqual([2, 3, 4]);
    const final = motor.reducir(estado, SEGUIR);
    expect(final.sucesos).toEqual([{ tipo: 'puesta', pagina: X, nuevas: 3, tablas: 4, paginas: 1 }]);
    expect(final.estado).toEqual({ paginas: [X], tablas: tablasPara([X]), tarea: null, guion: [] });
  });

  it('no crea ninguna si la de al lado ya está', () => {
    const { estado } = hacer(poner(X));
    const bajada = hacer([{ tipo: 'poner', pagina: X + 1 }, SEGUIR], estado);
    expect(bajada.sucesos).toEqual([{ tipo: 'baja', pagina: X + 1, tabla: tablaDe(X, 2) }]);
    const final = hacer(poner(X + 1), estado);
    expect(final.sucesos).toEqual([{ tipo: 'puesta', pagina: X + 1, nuevas: 0, tablas: 4, paginas: 2 }]);
  });

  it('guarda las páginas por orden de dirección', () => {
    expect(hacer([...poner(9), ...poner(3), ...poner(600)]).estado.paginas).toEqual([3, 9, 600]);
  });
});

describe('poner muchas', () => {
  it('las pone todas en un paso, con sus tablas', () => {
    const { estado, sucesos } = hacer([{ tipo: 'poner-varias', desde: 0, cuantas: 16, salto: 512 }]);
    expect(estado.paginas).toHaveLength(16);
    expect(estado.tablas).toHaveLength(19);
    expect(sucesos).toEqual([
      { tipo: 'puestas', desde: 0, cuantas: 16, salto: 512, nuevas: 18, tablas: 19, paginas: 16 },
    ]);
  });

  it.each([
    ['ninguna', { desde: 0, cuantas: 0, salto: 1 }, 'cuantas'],
    ['página y media', { desde: 0, cuantas: 1.5, salto: 1 }, 'cuantas'],
    ['un número roto', { desde: 0.5, cuantas: 2, salto: 1 }, 'direccion'],
    ['sin salto', { desde: 0, cuantas: 2, salto: 0 }, 'separacion'],
    ['salto hacia atrás', { desde: 9, cuantas: 2, salto: -1 }, 'separacion'],
    ['más allá del final', { desde: PAGINAS - 1, cuantas: 2, salto: 1 }, 'direccion'],
    ['demasiadas', { desde: 0, cuantas: 129, salto: 1 }, 'demasiadas'],
  ] as const)('se niega con %s', (_, orden, motivo) => {
    const { estado, sucesos } = hacer([{ tipo: 'poner-varias', ...orden }]);
    expect(estado).toBe(inicial);
    expect(sucesos).toEqual([{ tipo: 'no-procede', motivo }]);
  });

  it('se niega si alguna ya está', () => {
    const { estado } = hacer(poner(5));
    const paso = motor.reducir(estado, { tipo: 'poner-varias', desde: 4, cuantas: 2, salto: 1 });
    expect(paso).toEqual({ estado, sucesos: [{ tipo: 'no-procede', motivo: 'ya-esta', pagina: 5 }] });
    expect(texto(paso.sucesos)).toBe('La página `0x5000` ya está puesta.');
  });

  it('admite 128 justas, y ni una más', () => {
    const { estado } = hacer([{ tipo: 'poner-varias', desde: 0, cuantas: 128, salto: 1 }]);
    expect(estado.paginas).toHaveLength(128);
    expect(hacer([{ tipo: 'poner', pagina: 200 }], estado).sucesos).toEqual([
      { tipo: 'no-procede', motivo: 'demasiadas' },
    ]);
  });
});

describe('quitar una página', () => {
  it('libera también las tablas que se quedan vacías', () => {
    const { estado } = hacer([...poner(X), ...poner(X + 512)]);
    expect(estado.tablas).toHaveLength(5);
    const paso = motor.reducir(estado, { tipo: 'quitar', pagina: X + 512 });
    expect(paso.sucesos).toEqual([{ tipo: 'quitada', pagina: X + 512, liberadas: 1, tablas: 4, paginas: 1 }]);
    expect(paso.estado).toEqual(hacer(poner(X)).estado);
  });

  it('deja la primera tabla aunque no quede ninguna página', () => {
    const { estado } = hacer([...poner(X), { tipo: 'quitar', pagina: X }]);
    expect(estado).toEqual(inicial);
  });
});

describe('lo que no procede', () => {
  it.each([
    ['una dirección que no existe', [{ tipo: 'poner', pagina: -1 }], 'direccion'],
    ['la primera de la otra mitad', [{ tipo: 'poner', pagina: PAGINAS }], 'direccion'],
    ['medio número', [{ tipo: 'poner', pagina: 1.5 }], 'direccion'],
    ['quitar una que no existe', [{ tipo: 'quitar', pagina: 0.5 }], 'direccion'],
    [
      'otra orden a medias',
      [
        { tipo: 'poner', pagina: 7 },
        { tipo: 'poner', pagina: 8 },
      ],
      'ocupado',
    ],
    ['seguir sin nada a medias', [SEGUIR], 'nada-pendiente'],
    ['el guion vacío', [{ tipo: 'guion' }], 'nada-pendiente'],
  ] as const satisfies readonly (readonly [string, readonly Accion[], string])[])(
    '%s',
    (_, acciones, motivo) => {
      const antes = hacer(acciones.slice(0, -1)).estado;
      const { estado, sucesos } = hacer(acciones.slice(-1), antes);
      expect(estado).toBe(antes);
      expect(sucesos).toEqual([{ tipo: 'no-procede', motivo }]);
      expect(texto(sucesos)).toMatch(/\.$/u);
    },
  );

  it('dice qué página ya estaba o no está', () => {
    const { estado } = hacer(poner(7));
    expect(texto(hacer([{ tipo: 'poner', pagina: 7 }], estado).sucesos)).toBe(
      'La página `0x7000` ya está puesta.',
    );
    expect(texto(hacer([{ tipo: 'quitar', pagina: 8 }], estado).sucesos)).toBe(
      'La página `0x8000` no está puesta.',
    );
  });

  it('no echa la culpa a la dirección cuando lo que falla es la cantidad o la separación', () => {
    const varias = (cuantas: number, salto: number): string =>
      texto(hacer([{ tipo: 'poner-varias', desde: 0x401, cuantas, salto }]).sucesos);
    expect(varias(0, 1)).toBe('Hay que poner un número entero de páginas, y una por lo menos.');
    expect(varias(5, 0)).toBe(
      'De una página a la siguiente tiene que haber un número entero de páginas, y una por lo menos. Con cero serían todas la misma.',
    );
  });

  it('la última página del programa sí existe', () => {
    expect(hacer(poner(PAGINAS - 1)).estado.paginas).toEqual([PAGINAS - 1]);
  });
});

describe('el guion', () => {
  it('se sigue solo, y lo que está a medias va antes', () => {
    const estado = motor.iniciar({ guion: [{ tipo: 'poner', pagina: 1 }] });
    expect(motor.siguiente(estado)).toEqual({ tipo: 'guion' });
    const paso = motor.reducir(estado, { tipo: 'guion' });
    expect(paso.estado.guion).toEqual([]);
    expect(motor.siguiente(paso.estado)).toEqual(SEGUIR);
    expect(motor.siguiente(inicial)).toBeNull();
  });
});

describe('las preguntas de las escenas', () => {
  it.each([
    ['una-sola-pagina', 1],
    ['juntas-y-separadas', 2],
  ])('%s', (id, opcion) => {
    const escena = escenas.find((otra) => otra.id === id);
    if (escena === undefined) throw new Error(`No hay escena ${id}`);
    expect(responderEscena(mesaDelArbol.motor, escena)).toMatchObject({ clase: 'respondida', opcion });
  });
});

describe('las piezas', () => {
  const { estado } = hacer([...poner(X), ...poner(X + 1)]);

  it('son las cuentas, las tablas y las páginas', () => {
    expect(motor.piezas(estado)).toEqual([
      'cuentas',
      'tabla-3-0',
      `tabla-2-${tablaDe(X, 2).cual}`,
      `tabla-1-${tablaDe(X, 1).cual}`,
      `tabla-0-${tablaDe(X, 0).cual}`,
      'paginas',
    ]);
  });

  it('las cuentas dicen cuánto ocupan los datos, el árbol y la lista entera', () => {
    const cuentas = motor.examinar(estado, 'cuentas');
    expect(cuentas?.valor).toBe('16 KiB de tablas para 8 KiB de datos');
    expect(cuentas?.cifras?.map(({ valor }) => valor)).toEqual(['8 KiB', '16 KiB', '512 GiB']);
  });

  it('una tabla dice cuántas líneas tiene ocupadas y cuál lleva a cada sitio', () => {
    const ultima = motor.examinar(estado, `tabla-0-${tablaDe(X, 0).cual}`);
    expect(ultima?.nombre).toBe('La PT de `0x555555400000`');
    expect(ultima?.valor).toBe('2 líneas ocupadas de 512');
    expect(ultima?.partes).toEqual([
      `tabla-0-${tablaDe(X, 0).cual}/linea-344`,
      `tabla-0-${tablaDe(X, 0).cual}/linea-345`,
    ]);
    const linea = motor.examinar(estado, ultima?.partes[0] ?? '');
    expect(linea?.valor).toBe('Lleva a la página `0x555555558000`');
    expect(linea?.relaciones[0]).toMatchObject({ tipo: 'apunta', hacia: `pagina-${X}` });
    const primera = motor.examinar(estado, 'tabla-3-0/linea-170');
    expect(primera?.valor).toBe('Lleva a la PDPT de `0x550000000000`');
    expect(primera?.relaciones[0]).toMatchObject({ tipo: 'apunta', hacia: `tabla-2-${tablaDe(X, 2).cual}` });
  });

  it('una página dice sus cuatro líneas', () => {
    const pagina = motor.examinar(estado, `pagina-${X}`);
    expect(pagina?.valor).toBe('líneas 170, 341, 170 y 344');
    expect(pagina?.nombre).toBe('La página `0x555555558000`');
  });

  it.each(['nada', 'tabla-9-0', 'tabla-0-1', 'tabla-3-0/linea-5', 'pagina-1', 'pagina-x', 'tabla-3-0/otra'])(
    '«%s» no existe',
    (id) => {
      expect(motor.examinar(estado, id)).toBeNull();
    },
  );
});

describe('lo que se cuenta', () => {
  it('al bajar, crear, poner y quitar', () => {
    const { estado } = hacer(poner(X));
    expect(texto(hacer([{ tipo: 'poner', pagina: X }]).sucesos)).toBe(
      'Hay que poner la página `0x555555558000`. Se empieza por la PML4, que está siempre.',
    );
    expect(texto(hacer([{ tipo: 'poner', pagina: X }, SEGUIR]).sucesos)).toBe(
      'La línea 170 de la PML4 está vacía. Se crea una PDPT, otros 4 KiB, y se apunta ahí.',
    );
    expect(texto(hacer([{ tipo: 'poner', pagina: X + 1 }, SEGUIR], estado).sucesos)).toBe(
      'La línea 170 de la PML4 ya lleva a una PDPT. Se baja por ella.',
    );
    expect(texto(hacer(poner(X)).sucesos)).toBe(
      'La página se apunta en la línea 344 de la PT. Ha hecho falta crear 3 tablas. Van 4 tablas para 1 página.',
    );
    expect(texto(hacer(poner(X + 1), estado).sucesos)).toBe(
      'La página se apunta en la línea 345 de la PT. No ha hecho falta crear ninguna tabla. Van 4 tablas para 2 páginas.',
    );
    expect(texto(hacer(poner(X + 512), estado).sucesos)).toBe(
      'La página se apunta en la línea 344 de la PT. Ha hecho falta crear 1 tabla. Van 5 tablas para 2 páginas.',
    );
    expect(texto(hacer([{ tipo: 'quitar', pagina: X }], estado).sucesos)).toBe(
      'La página `0x555555558000` se va, y con ella 3 tablas que se han quedado vacías. Queda 1 tabla para 0 páginas.',
    );
    const dos = hacer(poner(X + 1), estado).estado;
    expect(texto(hacer([{ tipo: 'quitar', pagina: X }], dos).sucesos)).toBe(
      'La página `0x555555558000` se va. Sus tablas las usan otras páginas, así que siguen ahí. Quedan 4 tablas para 1 página.',
    );
    expect(texto(hacer([{ tipo: 'poner-varias', desde: 0, cuantas: 16, salto: 1 }]).sucesos)).toBe(
      'Entran 16 páginas seguidas a partir de `0x0`. Ha hecho falta crear 3 tablas. Van 4 tablas para 16 páginas.',
    );
    expect(texto(hacer([{ tipo: 'poner-varias', desde: 0, cuantas: 16, salto: 512 }]).sucesos)).toBe(
      'Entran 16 páginas a partir de `0x0`, una cada 2 MiB. Ha hecho falta crear 18 tablas. Van 19 tablas para 16 páginas.',
    );
    expect(texto(hacer([{ tipo: 'poner-varias', desde: 0, cuantas: 2, salto: 3 }]).sucesos)).toMatch(
      /una cada 12 KiB/u,
    );
  });

  it('una tanda que no crea ninguna tabla, y una de una sola página', () => {
    const { estado } = hacer([{ tipo: 'poner-varias', desde: 0, cuantas: 16, salto: 1 }]);
    const entra = (desde: number, cuantas: number, salto: number): string =>
      texto(hacer([{ tipo: 'poner-varias', desde, cuantas, salto }], estado).sucesos);
    expect(entra(16, 16, 1)).toBe(
      'Entran 16 páginas seguidas a partir de `0x10000`. No ha hecho falta crear ninguna tabla. Van 4 tablas para 32 páginas.',
    );
    expect(entra(16, 1, 1)).toBe(
      'Entra la página `0x10000`. No ha hecho falta crear ninguna tabla. Van 4 tablas para 17 páginas.',
    );
  });

  it('una separación rara se redondea, y una exacta no', () => {
    const cada = (salto: number): string =>
      motor.describir({ tipo: 'poner-varias', desde: 0, cuantas: 2, salto }, inicial);
    expect(cada(10_000_000_000)).toBe('Poner 2 páginas, una cada unos 37 TiB');
    expect(cada(2499)).toBe('Poner 2 páginas, una cada 9996 KiB');
    expect(cada(2501)).toBe('Poner 2 páginas, una cada unos 10 MiB');
    expect(cada(367_002)).toBe('Poner 2 páginas, una cada unos 1434 MiB');
    expect(cada(512 ** 3)).toBe('Poner 2 páginas, una cada 512 GiB');
  });

  it.each([Number.NaN, Infinity, 1e300, -1, 0.5, PAGINAS])('con %s no enseña un número imposible', (raro) => {
    const vista = (accion: Accion): string => motor.describir(accion, inicial);
    expect(vista({ tipo: 'poner', pagina: raro })).toBe('Poner una página que no existe');
    expect(vista({ tipo: 'quitar', pagina: raro })).toBe('Quitar una página que no existe');
    const varias = (desde: number, entran: number, salto: number): string =>
      vista({ tipo: 'poner-varias', desde, cuantas: entran, salto });
    expect(varias(raro, 2, 1)).toBe('Poner páginas que no existen');
    expect(varias(raro, 1, 1)).toBe('Poner una página que no existe');
    const entero = Number.isInteger(raro) && raro > 0;
    expect(varias(0, raro, 1)).toBe(
      raro === PAGINAS
        ? 'Poner 34\u202F359\u202F738\u202F368 páginas seguidas'
        : entero
          ? 'Poner páginas que no existen'
          : 'Poner un número de páginas que no vale',
    );
    expect(varias(0, 2, raro)).toBe(
      entero ? 'Poner páginas que no existen' : 'Poner páginas con una separación que no vale',
    );
  });

  it('antes de hacerlo, se dice qué va a pasar', () => {
    const { estado } = hacer([{ tipo: 'poner', pagina: X }]);
    const vista = (accion: Accion, en: Estado = inicial): string => motor.describir(accion, en);
    expect(vista({ tipo: 'poner', pagina: X })).toBe('Poner la página `0x555555558000`');
    expect(vista({ tipo: 'quitar', pagina: X })).toBe('Quitar la página `0x555555558000`');
    expect(vista({ tipo: 'poner-varias', desde: 0, cuantas: 16, salto: 512 })).toBe(
      'Poner 16 páginas, una cada 2 MiB',
    );
    expect(vista({ tipo: 'poner-varias', desde: 0, cuantas: 16, salto: 1 })).toBe(
      'Poner 16 páginas seguidas',
    );
    expect(vista({ tipo: 'poner-varias', desde: 3, cuantas: 1, salto: 9 })).toBe('Poner la página `0x3000`');
    expect(vista({ tipo: 'poner-varias', desde: 3, cuantas: 0, salto: 1 })).toBe(
      'Poner un número de páginas que no vale',
    );
    expect(vista({ tipo: 'poner-varias', desde: 3, cuantas: 5, salto: 0 })).toBe(
      'Poner páginas con una separación que no vale',
    );
    expect(vista(SEGUIR, estado)).toBe('Mirar la línea 170 de la PML4');
    expect(vista(SEGUIR, hacer([SEGUIR, SEGUIR, SEGUIR], estado).estado)).toBe('Apuntar la página en la PT');
    expect(vista(SEGUIR)).toBe('No hay nada a medias');
    expect(vista({ tipo: 'guion' })).toBe('No queda nada en el guion');
    expect(vista({ tipo: 'guion' }, motor.iniciar({ guion: [{ tipo: 'poner', pagina: 0 }] }))).toBe(
      'Poner la página `0x0`',
    );
  });

  it('de una página que va detrás de todas dice a cuánto está', () => {
    const { estado } = hacer(poner(X));
    const vista = (pagina: number): string => motor.describir({ tipo: 'poner', pagina }, estado);
    expect(vista(X + 512)).toBe('Poner la página `0x555555758000`, a 2 MiB de la más alta');
    expect(vista(X - 1)).toBe('Poner la página `0x555555557000`');
    expect(vista(X)).toBe('Poner la página `0x555555558000`');
  });
});
