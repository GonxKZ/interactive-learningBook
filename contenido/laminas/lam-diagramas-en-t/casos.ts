/**
 * Lo que pasa en cada caso, compilación a compilación. Lo que sale de cada una lo dice la regla de
 * `ejemplos/compiladores-que-se-compilan/tes`, y si dos archivos salen iguales lo dicen los compiladores de verdad de
 * `ejemplos/compiladores-que-se-compilan/arroba`. Las dos cosas las mira `pruebas/laminas/lam-diagramas-en-t.prueba.ts`.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';

export const HISTORIAS = ['mudanza', 'pascal', 'gcc', 'caminos'] as const;
export type Historia = (typeof HISTORIAS)[number];

/** Un compilador: el lenguaje que lee, el que escribe y el suyo. */
export interface T {
  readonly de: string;
  readonly a: string;
  readonly en: string;
}

/** El centro de una T, en brazos hacia la derecha y en renglones hacia quien mira. */
export type Lugar = readonly [columna: number, renglon: number];

export interface Ficha extends T {
  readonly id: string;
  readonly lugar: Lugar;
  /** Lleva dentro algo que no debería: un error, o una trampa. */
  readonly carga?: boolean;
  /** Es la segunda igual que hay en el dibujo. */
  readonly otra?: true;
  /** Lo que pone en la etiqueta que le cuelga del pie. */
  readonly cuelga?: string;
  /** Cuál de las dos versiones es, si hay dos. */
  readonly version?: 1 | 2;
  /** Está de paso, y no es ninguna pieza de la lámina. */
  readonly ajena?: true;
}

export interface Nota {
  readonly dice: string;
  readonly en: Lugar;
  /** Las dos que se comparan. */
  readonly une?: readonly [string, string];
}

export interface Estado {
  /** La bandeja en la que ocurre. Las demás están enteras. */
  readonly historia?: Historia;
  readonly mira?: string;
  readonly hay?: readonly Ficha[];
  /** Quién compila en este paso y qué sale. */
  readonly compila?: readonly [con: Ficha, sale: Ficha];
  readonly rotulo?: string;
  readonly nota?: Nota;
  /** Lo que pone en la T que enseña a leer las demás. */
  readonly leyenda?: T;
}
export const REPOSO: Estado = {};

/* — Las fichas de cada historia ——————————————————————————————————————————————————— */

const C_A_X86 = { de: 'C', a: 'x86' } as const;
const CPP_A_X86 = { de: 'C++', a: 'x86' } as const;
const PASCAL_A_M = { de: 'Pascal', a: 'M' } as const;
export const FICHAS: Readonly<Record<Historia, readonly Ficha[]>> = {
  mudanza: [
    { id: 'viejo', de: 'BCPL', a: 'A', en: 'A', lugar: [2.6, 2.6] },
    { id: 'fuente', de: 'BCPL', a: 'B', en: 'BCPL', lugar: [2.6, 0.6] },
    { id: 'cruzado', de: 'BCPL', a: 'B', en: 'A', lugar: [4.1, 1.6] },
    { id: 'nuevo', de: 'BCPL', a: 'B', en: 'B', lugar: [5.6, 0.6] },
  ],
  pascal: [
    { id: 'fuente', ...PASCAL_A_M, en: 'Pascal', lugar: [1.1, 0.6] },
    { id: 'a-mano', ...PASCAL_A_M, en: 'otro', lugar: [2.6, 1.6] },
    { id: 'primero', ...PASCAL_A_M, en: 'M', lugar: [4.1, 0.6] },
  ],
  gcc: [
    { id: 'el-de-antes', ...CPP_A_X86, en: 'x86', lugar: [2.6, 3.6] },
    { id: 'fuente', ...CPP_A_X86, en: 'C++', lugar: [4.1, 0.6] },
    { id: 'una', ...CPP_A_X86, en: 'x86', lugar: [4.1, 2.6] },
    { id: 'dos', ...CPP_A_X86, en: 'x86', lugar: [5.6, 1.6] },
    { id: 'tres', ...CPP_A_X86, en: 'x86', lugar: [7.1, 0.6] },
  ],
  caminos: [
    { id: 'otro', ...C_A_X86, en: 'x86', lugar: [2.6, 2.6] },
    { id: 'fuente', ...C_A_X86, en: 'C', lugar: [2.6, 0.6] },
    { id: 'aparte', ...C_A_X86, en: 'x86', lugar: [4.1, 1.6] },
    { id: 'comprobado', ...C_A_X86, en: 'x86', lugar: [5.6, 0.6] },
    { id: 'dudoso', ...C_A_X86, en: 'x86', lugar: [5.6, 3.2] },
  ],
};

/** Dónde se pone la fuente en cada compilación. Donde ha estado queda su hueco. */
export const PUESTOS: Readonly<Record<Historia, readonly Lugar[]>> = {
  mudanza: [
    [1.1, 1.6],
    [2.6, 0.6],
  ],
  pascal: [[1.1, 0.6]],
  gcc: [
    [1.1, 2.6],
    [2.6, 1.6],
    [4.1, 0.6],
  ],
  caminos: [
    [1.1, 1.6],
    [2.6, 0.6],
  ],
};

/* — Los casos —————————————————————————————————————————————————————————————————————— */

type Pide = string | readonly [id: string, cambia: Partial<Ficha>];
interface Resto extends Omit<Estado, 'historia' | 'mira' | 'hay' | 'compila'> {
  /** En qué compilación está la fuente, desde 0. */
  readonly vez?: number;
  /** El que compila. Lo que sale es lo que se mira. */
  readonly con?: string;
}
const CARGA = { carga: true } as const;
const V1 = { version: 1 } as const;
const V2 = { version: 2 } as const;

const paso =
  (historia: Historia) =>
  (mira: string, cuales: readonly Pide[], { vez = 0, con, ...resto }: Resto = {}): Estado => {
    const hay = cuales.map((una): Ficha => {
      const [id, cambia] = typeof una === 'string' ? [una, {}] : una;
      const ficha = FICHAS[historia].find((esta) => esta.id === id);
      const puesto = PUESTOS[historia][vez];
      if (ficha === undefined) return { id, de: '', a: '', en: '', lugar: [0, 0], ...cambia };
      return { ...ficha, ...(id === 'fuente' && puesto !== undefined && { lugar: puesto }), ...cambia };
    });
    const quien = hay.find(({ id }) => id === con);
    const sale = hay.findLast(({ id }) => id === mira);
    return {
      historia,
      mira,
      hay,
      ...(quien !== undefined && sale !== undefined && { compila: [quien, sale] }),
      ...resto,
    };
  };

const EN_A = { rotulo: 'en la máquina A' } as const;
const EN_B = { rotulo: 'en la máquina B' } as const;
const mudanza = paso('mudanza');
const pascal = paso('pascal');
const gcc = paso('gcc');
const caminos = paso('caminos');

/** Donde se ha hecho `sale` cuando compila otro que no es el de su sitio. */
const OTRA_VEZ = { otra: true } as const;
const ENTRE_LAS_DOS_ULTIMAS: Pick<Nota, 'en' | 'une'> = { en: [7.1, 3.2], une: ['dos', 'tres'] };
const CON_EL_DUDOSO: Pick<Nota, 'en'> = { en: [5.6, 2.4] };

export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'cambia-el-pie': [
    { leyenda: { ...C_A_X86, en: 'C' } },
    { leyenda: { ...C_A_X86, en: 'x86' } },
    { leyenda: { ...C_A_X86, en: 'ARM' } },
  ],
  'tres-que-existen': [
    { leyenda: { ...C_A_X86, en: 'x86' } },
    { leyenda: { de: 'C', a: 'ARM', en: 'x86' } },
    { leyenda: { de: 'arroba', a: 'C', en: 'C' } },
  ],

  mudarse: [
    mudanza('viejo', ['viejo'], EN_A),
    mudanza('fuente', ['viejo', 'fuente'], EN_A),
    mudanza('cruzado', ['viejo', 'fuente', 'cruzado'], { ...EN_A, con: 'viejo' }),
    mudanza('nuevo', ['viejo', 'fuente', 'cruzado', 'nuevo'], { ...EN_A, con: 'cruzado', vez: 1 }),
    mudanza('nuevo', ['nuevo'], EN_B),
  ],
  'copiar-el-cruzado': [
    mudanza('cruzado', ['viejo', 'fuente', 'cruzado'], { ...EN_A, con: 'viejo' }),
    mudanza('cruzado', ['cruzado'], { ...EN_B, nota: { dice: 'aquí no corre', en: [2.3, 2.6] } }),
    mudanza('nuevo', ['viejo', 'fuente', 'cruzado', 'nuevo'], { ...EN_A, con: 'cruzado', vez: 1 }),
  ],
  'empezar-por-la-b': [
    mudanza('fuente', ['fuente'], { ...EN_B, vez: 1 }),
    mudanza('fuente', ['fuente'], { ...EN_B, vez: 1, nota: { dice: 'nadie lee BCPL', en: [4.5, 1.6] } }),
    mudanza('viejo', ['viejo', 'fuente'], EN_A),
  ],
  'con-un-compilador-de-c': [
    mudanza(
      'fuente',
      [['de-c', { de: 'C', a: 'A', en: 'A', lugar: [2.6, 2.6], ajena: true }], 'fuente'],
      EN_A,
    ),
    mudanza(
      'fuente',
      [
        ['de-c', { de: 'C', a: 'A', en: 'A', lugar: [2.6, 2.6], ajena: true }],
        ['fuente', { lugar: [1.1, 0.6] }],
      ],
      { ...EN_A, nota: { dice: 'no encajan', en: [3.4, 1.4] } },
    ),
  ],
  'un-ano-despues': [
    mudanza('nuevo', [['nuevo', { lugar: [2.6, 2.6] }]], EN_B),
    mudanza('fuente', [['nuevo', { lugar: [2.6, 2.6] }], 'fuente'], EN_B),
    mudanza(
      'nuevo',
      [['nuevo', { lugar: [2.6, 2.6] }], 'fuente', ['nuevo', { lugar: [4.1, 1.6], ...OTRA_VEZ }]],
      { ...EN_B, con: 'nuevo' },
    ),
  ],

  'dos-semanas-en-casa': [
    pascal('fuente', ['fuente']),
    pascal('a-mano', ['fuente', 'a-mano']),
    pascal('primero', ['fuente', 'a-mano', 'primero'], { con: 'a-mano' }),
    pascal('primero', ['fuente', ['primero', { lugar: [2.6, 1.6] }], ['primero', OTRA_VEZ]], {
      con: 'primero',
    }),
  ],
  'primero-en-fortran': [
    pascal('fuente', [['fuente', { en: 'Fortran' }]]),
    pascal('fuente', [['fuente', { en: 'Fortran' }]], { nota: { dice: 'no se traduce', en: [3.1, 1.6] } }),
    pascal('fuente', ['fuente']),
  ],
  'un-error-en-la-copia': [
    pascal('a-mano', ['fuente', ['a-mano', CARGA]]),
    pascal('primero', ['fuente', ['a-mano', CARGA], ['primero', CARGA]], { con: 'a-mano' }),
    pascal(
      'primero',
      ['fuente', ['primero', { lugar: [2.6, 1.6], ...CARGA }], ['primero', { ...OTRA_VEZ, ...CARGA }]],
      { con: 'primero' },
    ),
  ],

  'tres-etapas': [
    gcc('el-de-antes', ['fuente', 'el-de-antes']),
    gcc('una', ['fuente', 'el-de-antes', 'una'], { con: 'el-de-antes' }),
    gcc('dos', ['fuente', 'el-de-antes', 'una', 'dos'], { con: 'una', vez: 1 }),
    gcc('tres', ['fuente', 'el-de-antes', 'una', 'dos', 'tres'], { con: 'dos', vez: 2 }),
    gcc('tres', ['fuente', 'el-de-antes', 'una', 'dos', 'tres'], {
      vez: 2,
      nota: { dice: 'iguales', ...ENTRE_LAS_DOS_ULTIMAS },
    }),
  ],
  'la-primera-con-la-segunda': [
    gcc('dos', ['fuente', 'el-de-antes', 'una', 'dos'], { con: 'una', vez: 1 }),
    gcc('una', ['fuente', 'el-de-antes', 'una', 'dos'], {
      vez: 1,
      nota: { dice: 'distintas', en: [5.5, 3.6], une: ['una', 'dos'] },
    }),
  ],
  'no-salen-iguales': [
    gcc('dos', ['fuente', 'el-de-antes', 'una', ['dos', { cuelga: '10:02' }]], { con: 'una', vez: 1 }),
    gcc(
      'tres',
      ['fuente', 'el-de-antes', 'una', ['dos', { cuelga: '10:02' }], ['tres', { cuelga: '10:31' }]],
      { vez: 2, nota: { dice: 'distintas', en: [7.1, 3.4], une: ['dos', 'tres'] } },
    ),
    gcc('tres', ['fuente', 'el-de-antes', 'una', 'dos', 'tres'], {
      vez: 2,
      nota: { dice: 'iguales', ...ENTRE_LAS_DOS_ULTIMAS },
    }),
  ],
  'iguales-y-mal': [
    gcc('fuente', [['fuente', CARGA], 'el-de-antes']),
    gcc('una', [['fuente', CARGA], 'el-de-antes', ['una', CARGA]], { con: 'el-de-antes' }),
    gcc('tres', [['fuente', CARGA], 'el-de-antes', ['una', CARGA], ['dos', CARGA], ['tres', CARGA]], {
      vez: 2,
      nota: { dice: 'iguales', ...ENTRE_LAS_DOS_ULTIMAS },
    }),
  ],

  'dos-caminos': [
    caminos('dudoso', ['dudoso']),
    caminos('fuente', ['dudoso', 'fuente']),
    caminos('otro', ['dudoso', 'fuente', 'otro']),
    caminos('aparte', ['dudoso', 'fuente', 'otro', 'aparte'], { con: 'otro' }),
    caminos('comprobado', ['dudoso', 'fuente', 'otro', 'aparte', 'comprobado'], {
      con: 'aparte',
      vez: 1,
      nota: { dice: 'iguales', ...CON_EL_DUDOSO },
    }),
  ],
  'demasiado-pronto': [
    caminos('aparte', ['dudoso', 'fuente', 'otro', 'aparte'], { con: 'otro' }),
    caminos('aparte', ['dudoso', 'fuente', 'otro', 'aparte'], {
      nota: { dice: 'distintos', en: [3.75, 3.75] },
    }),
  ],
  'con-una-trampa': [
    caminos('dudoso', [['dudoso', CARGA]]),
    caminos('aparte', [['dudoso', CARGA], 'fuente', 'otro', 'aparte'], { con: 'otro' }),
    caminos('comprobado', [['dudoso', CARGA], 'fuente', 'otro', 'aparte', 'comprobado'], {
      con: 'aparte',
      vez: 1,
      nota: { dice: 'distintos', ...CON_EL_DUDOSO },
    }),
  ],
  'consigo-mismo': [
    caminos('dudoso', [['dudoso', { lugar: [2.6, 2.6], ...CARGA }], 'fuente']),
    caminos(
      'dudoso',
      [
        ['dudoso', { lugar: [2.6, 2.6], ...CARGA }],
        'fuente',
        ['dudoso', { lugar: [4.1, 1.6], ...CARGA, ...OTRA_VEZ }],
      ],
      { con: 'dudoso', nota: { dice: 'iguales', en: [4.2, 3.6] } },
    ),
  ],
  'lo-hizo-el-de-antes': [
    caminos('dudoso', [['dudoso', V2]]),
    caminos(
      'dudoso',
      [
        ['dudoso', { lugar: [2.6, 2.6], ...V2 }],
        ['fuente', V2],
        ['dudoso', { lugar: [4.1, 1.6], ...V2, ...OTRA_VEZ }],
      ],
      { con: 'dudoso', nota: { dice: 'distintos', en: [4.2, 3.6] } },
    ),
    caminos('aparte', [['dudoso', V2], ['fuente', V1], 'otro', ['aparte', V1]], { con: 'otro' }),
    caminos('comprobado', [['dudoso', V2], ['fuente', V2], 'otro', ['aparte', V1], ['comprobado', V2]], {
      con: 'aparte',
      vez: 1,
      nota: { dice: 'iguales', ...CON_EL_DUDOSO },
    }),
  ],
  'la-misma-trampa': [
    caminos('otro', [['dudoso', CARGA], 'fuente', ['otro', CARGA]]),
    caminos('aparte', [['dudoso', CARGA], 'fuente', ['otro', CARGA], ['aparte', CARGA]], { con: 'otro' }),
    caminos(
      'comprobado',
      [['dudoso', CARGA], 'fuente', ['otro', CARGA], ['aparte', CARGA], ['comprobado', CARGA]],
      { con: 'aparte', vez: 1, nota: { dice: 'iguales', ...CON_EL_DUDOSO } },
    ),
  ],
  'escrita-en-la-fuente': [
    caminos('fuente', [
      ['dudoso', CARGA],
      ['fuente', CARGA],
    ]),
    caminos('aparte', [['dudoso', CARGA], ['fuente', CARGA], 'otro', ['aparte', CARGA]], { con: 'otro' }),
    caminos(
      'comprobado',
      [['dudoso', CARGA], ['fuente', CARGA], 'otro', ['aparte', CARGA], ['comprobado', CARGA]],
      { con: 'aparte', vez: 1, nota: { dice: 'iguales', ...CON_EL_DUDOSO } },
    ),
  ],
};
export const estadoDelPaso = pasosDe(PASOS);
