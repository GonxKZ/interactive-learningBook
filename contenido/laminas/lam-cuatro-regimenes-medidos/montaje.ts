/**
 * Un tablero con dos ejes. A lo ancho, quién decide que un objeto sobra. De atrás adelante, de dónde sale el hueco: en el
 * carril del fondo, de una lista, y en el de delante, del sitio siguiente. Cada versión está en su casilla, y pasar de una
 * a otra es cambiar una sola cosa.
 *
 * Todo va a la misma escala. Los tres nodos son los que hay vivos en el peor momento, que en Java ocupan 24 MiB. Así, en
 * 128 MiB caben dieciséis y en 32, cuatro. Los 1540 de Epsilon son doce pisos de dieciséis.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Las versiones ---- */

/** Un trozo de nodo: los dos punteros del árbol, los contadores o lo que añade quien da la memoria. */
type Trozo = readonly [clase: 'dato' | 'cuenta' | 'resto', palabras: number];
const DE_MALLOC: readonly Trozo[] = [
  ['resto', 1],
  ['dato', 2],
  ['resto', 1],
];
const DE_JAVA: readonly Trozo[] = [
  ['resto', 1.5],
  ['dato', 1],
  ['resto', 0.5],
];
interface Version {
  readonly nombre: string;
  readonly decide: Decide;
  readonly sale: Sale;
  readonly x: number;
  readonly nodo: readonly Trozo[];
  /** Los MiB que se le dan, si no son solo los que ocupan sus nodos vivos. */
  readonly monton?: number;
}
type Decide = 'programa' | 'dueno' | 'contador' | 'recolector';
type Sale = 'lista-de-huecos' | 'siguiente-sitio';

const MIB = 2 ** 20;
const BYTES_DE_JAVA = 24;
/** Todos los nodos que se crean, que es lo que imprime el programa. */
const NODOS = 67_283_631;
const SIN_RECUPERAR = Math.round((NODOS * BYTES_DE_JAVA) / MIB);

const VERSIONES = {
  malloc: { nombre: 'malloc', decide: 'programa', sale: 'lista-de-huecos', x: -15.4, nodo: DE_MALLOC },
  'con-box': { nombre: 'Box', decide: 'dueno', sale: 'lista-de-huecos', x: -8.8, nodo: DE_MALLOC },
  'con-rc': {
    nombre: 'Rc',
    decide: 'contador',
    sale: 'lista-de-huecos',
    x: -2.3,
    nodo: [
      ['resto', 1],
      ['cuenta', 2],
      ['dato', 2],
      ['resto', 1],
    ],
  },
  cpython: {
    nombre: 'CPython',
    decide: 'contador',
    sale: 'lista-de-huecos',
    x: 4.1,
    nodo: [
      ['resto', 2],
      ['cuenta', 1],
      ['resto', 1],
      ['dato', 2],
    ],
  },
  arena: { nombre: 'arena', decide: 'programa', sale: 'siguiente-sitio', x: -15.4, nodo: [['dato', 2]] },
  'con-holgura': {
    nombre: 'Serial',
    decide: 'recolector',
    sale: 'siguiente-sitio',
    x: 11.4,
    nodo: DE_JAVA,
    monton: 128,
  },
  'sin-holgura': {
    nombre: 'Serial',
    decide: 'recolector',
    sale: 'siguiente-sitio',
    x: 18.7,
    nodo: DE_JAVA,
    monton: 32,
  },
  'con-epsilon': {
    nombre: 'Epsilon',
    decide: 'recolector',
    sale: 'siguiente-sitio',
    x: 26,
    nodo: DE_JAVA,
    monton: SIN_RECUPERAR,
  },
} as const satisfies Record<string, Version>;
type Cual = keyof typeof VERSIONES;
const CUALES = [
  'malloc',
  'con-box',
  'con-rc',
  'cpython',
  'arena',
  'con-holgura',
  'sin-holgura',
  'con-epsilon',
] as const satisfies readonly Cual[];
const version = (cual: Cual): Version => VERSIONES[cual];

/* ---- El recorrido ---- */

interface Paso {
  readonly pieza: Cual;
  /** De cuál se parte, y qué es lo que cambia. */
  readonly viene?: Cual;
  readonly cambia?: Decide | Sale | 'sistema';
}
const RECORRIDOS = {
  'del-mas-parecido-al-menos': [
    { pieza: 'malloc' },
    { pieza: 'con-box', viene: 'malloc', cambia: 'dueno' },
    { pieza: 'con-rc', viene: 'con-box', cambia: 'contador' },
    { pieza: 'arena', viene: 'malloc', cambia: 'siguiente-sitio' },
    { pieza: 'con-holgura', viene: 'arena', cambia: 'recolector' },
    { pieza: 'sin-holgura', viene: 'con-holgura' },
    { pieza: 'con-epsilon', viene: 'con-holgura', cambia: 'sistema' },
  ],
} as const satisfies Record<string, readonly Paso[]>;
const PASOS: readonly Paso[] = RECORRIDOS['del-mas-parecido-al-menos'];

export interface Estado {
  /** El paso en el que se está, o `null` si están todas. */
  readonly paso: number | null;
}
export const REPOSO: Estado = { paso: null };
export const estadoDelPaso = ((nombre, paso) => {
  suPaso(RECORRIDOS[suRecorrido(RECORRIDOS, nombre)], paso);
  return { paso };
}) satisfies EstadoDelPaso<Estado>;

const pasoDe = ({ paso }: Estado): Paso | null => (paso === null ? null : (PASOS[paso] ?? null));
const enSuPaso = (cual: Cual): number => PASOS.findIndex(({ pieza }) => pieza === cual);
/** Si ya se ha llegado a esa versión. CPython no está en el recorrido, y solo se ve en el papel. */
const esta = (cual: Cual, { paso }: Estado): boolean =>
  paso === null || (enSuPaso(cual) >= 0 && enSuPaso(cual) <= paso);
const luzDe = (cual: Cual, estado: Estado): number => (pasoDe(estado)?.pieza === cual ? 1 : 0);
/** Lo que cambia se enciende del todo, y lo que se queda igual, a medias. */
function luzDelEje(cual: Decide | Sale, estado: Estado): number {
  const paso = pasoDe(estado);
  if (paso === null) return 0;
  if (paso.cambia === cual) return 1;
  const { decide, sale } = version(paso.pieza);
  return decide === cual || sale === cual ? 0.3 : 0;
}

/* ---- El tablero ---- */

const SUELO = 0.4;
/** Donde empieza cada carril, de atrás adelante, y lo que mide. */
const CARRIL: Readonly<Record<Sale, number>> = { 'lista-de-huecos': -7.6, 'siguiente-sitio': 3 };
const HONDO = 10.1;
const DERECHA = 30.2;
/** Lo que mide a lo ancho cada ocho bytes, y de una fila de nodos a la siguiente. */
const [PALABRA, FILA] = [0.6, 1.5];
const POR_COLUMNA = 4;
const MATERIAL: Readonly<Record<Trozo[0], Material>> = { dato: 'oro', cuenta: 'cobre', resto: 'aluminio' };
const palabras = (nodo: readonly Trozo[]): number => nodo.reduce((van, [, cuantas]) => van + cuantas, 0);
const interfaz = { letra: 'interfaz' } as const;

/** El sitio de un nodo: en qué columna y en qué fila de su montón. */
const enFilas = (cual: Cual, fila: number): number => CARRIL[version(cual).sale] + 0.9 + (fila + 0.5) * FILA;

/** Los que salen de una lista caen donde había hueco. Los otros van seguidos. */
const SUELTOS: readonly (readonly [dx: number, dz: number])[] = [
  [-0.7, -0.1],
  [0.6, 0.35],
  [-0.2, 1.15],
];
function sitioDelNodo(cual: Cual, i: number): readonly [x: number, z: number] {
  const { x, sale, monton } = version(cual);
  if (sale === 'lista-de-huecos') {
    const [dx, dz] = SUELTOS[i] ?? [0, 0];
    return [x + dx, enFilas(cual, i) + dz];
  }
  // En una bandeja, el primero va en la esquina.
  const columnas = monton === undefined ? 1 : huecosDe(monton) / POR_COLUMNA;
  const primera = x - ((Math.min(columnas, 4) - 1) / 2) * 3 * PALABRA;
  return [primera, enFilas(cual, i)];
}
/** Cuántos nodos de los dibujados caben en un montón. */
const huecosDe = (monton: number): number => (monton / BYTES_DE_JAVA) * 3;

function nodos(cual: Cual, estado: Estado): readonly Solido[] {
  const { nodo, sale } = version(cual);
  // Los de Epsilon van encima de todo lo que ha ido pidiendo.
  const alto = cual === 'con-epsilon' ? PISOS * PISO : 0;
  const base = SUELO + (sale === 'siguiente-sitio' ? 0.3 : 0) + alto;
  const seVe = esta(cual, estado);
  const viene = PASOS[enSuPaso(cual)]?.viene ?? cual;
  const pegados = sale === 'siguiente-sitio';
  return [0, 1, 2].flatMap((i) => {
    const [x, z] = sitioDelNodo(cual, i);
    // Mientras no toca, espera debajo del de la versión de la que viene. Así se le ve ir de una a otra.
    const [antesX, antesZ] = sitioDelNodo(viene, i);
    let van = x - (palabras(nodo) * PALABRA) / 2;
    return nodo.map(([clase, cuantas], j) => {
      const ancho = cuantas * PALABRA;
      const en: V3 = seVe ? [van + ancho / 2, base, z] : [antesX, 0.1, antesZ];
      van += ancho;
      const mide: V3 = seVe
        ? [ancho - 0.05, clase === 'resto' ? 0.5 : 0.75, FILA - (pegados ? 0.08 : 0.4)]
        : [0.3, 0.1, 0.3];
      return caja(`${cual}/${String(i)}/${String(j)}`, cual, en, mide, MATERIAL[clase], {
        luz: seVe && clase !== 'resto' ? luzDe(cual, estado) : 0,
        aparte: [0, 1.4, 0],
      });
    });
  });
}

/* ---- Lo que rodea a los nodos ---- */

const PISO = 0.18;
/** Doce veces 128 MiB, y el pico que falta no llega a un nodo de los dibujados. */
const PISOS = Math.floor(SIN_RECUPERAR / 128);

function bandeja(cual: Cual, estado: Estado): readonly Solido[] {
  const { x, sale, monton, nodo } = version(cual);
  if (sale === 'lista-de-huecos') return [];
  const luz = luzDe(cual, estado) * 0.35;
  const hueco = palabras(nodo) * PALABRA;
  const filas = monton === undefined ? 3 : POR_COLUMNA;
  const columnas = monton === undefined ? 1 : Math.min(4, huecosDe(monton) / POR_COLUMNA);
  const z = CARRIL[sale] + 0.9 + (filas * FILA) / 2;
  const [ancho, hondo] = [columnas * hueco + 0.35, filas * FILA + 0.3];
  const fondo = caja(`${cual}/bandeja`, cual, [x, SUELO, z], [ancho, 0.3, hondo], 'plastico', {
    luz,
    tono: -0.35,
  });
  if (cual === 'arena') return [fondo];
  if (cual !== 'con-epsilon')
    return [
      fondo,
      // Los sitios que hay, estén ocupados o no.
      {
        id: `${cual}/huecos`,
        pieza: cual,
        forma: 'caja',
        en: [x - ((columnas - 1) / 2) * hueco, SUELO + 0.3, enFilas(cual, 0)],
        mide: [hueco - 0.14, 0.06, FILA - 0.14],
        copias: { cuantas: [columnas, 1, filas], paso: [hueco, 0, FILA] },
        material: 'plastico',
        luz,
      },
    ];
  // Lo que no se recupera se queda debajo, piso sobre piso. Son páginas que han salido del sistema.
  const seVe = esta(cual, estado);
  return [
    fondo,
    ...Array.from({ length: PISOS }, (_, i) =>
      caja(
        `con-epsilon/piso/${String(i)}`,
        cual,
        seVe ? [x, SUELO + 0.3 + i * PISO, z] : [SISTEMA.x, 0.1, SISTEMA.z],
        seVe ? [ancho - 0.3, PISO - 0.04, hondo - 0.25] : [1, 0.1, 1],
        'papel',
        { tono: i % 2 === 0 ? 0 : -0.45, luz: seVe ? luz : 0 },
      ),
    ),
  ];
}

/** Las veces que pasa el recolector por cada una, sumando las cortas y las completas. */
const VECES: Readonly<Partial<Record<Cual, string>>> = {
  'con-holgura': '45 veces',
  'sin-holgura': `${String(176 + 28)} veces`,
  'con-epsilon': 'nunca',
};

/** El letrero de cada una: cómo se llama y lo que ocupa. Las del recolector llevan además, en su cinta, cuánto pasa. */
function letreros(cual: Cual, estado: Estado): readonly Solido[] {
  const { x, nombre, sale, nodo, monton } = version(cual);
  const ocupa = monton === undefined ? `${String(palabras(nodo) * 8)} bytes` : `${String(monton)} MiB`;
  const luz = luzDe(cual, estado);
  const veces = VECES[cual];
  return [
    caja(`${cual}/letrero`, cual, [x, SUELO, CARRIL[sale] + 8.6], [6.4, 0.3, 2.9], 'papel', {
      luz,
      // A la de Epsilon le da la sombra de sus pisos por detrás, y lo escrito va un poco más adelante.
      impresos:
        cual === 'con-epsilon'
          ? [letra(nombre, 1.4, [0, -0.25]), letra(ocupa, 1.25, [0, 0.9], interfaz)]
          : [letra(nombre, 1.4, [0, -0.65]), letra(ocupa, 1.25, [0, 0.8], interfaz)],
    }),
    ...(veces === undefined
      ? []
      : [
          caja(`${cual}/veces`, cual, [x, SUELO, CARRIL['lista-de-huecos'] + 6], [7, 0.25, 2], 'papel', {
            luz,
            impresos: [letra(veces, 1.25, [0, 0], interfaz)],
          }),
        ]),
  ];
}

/* ---- Quién decide ---- */

const CABECERA = { z: -10.4, hondo: 5 } as const;
const DECIDEN = [
  { cual: 'programa', nombre: 'programa', x: -15.4, ancho: 6.4 },
  { cual: 'dueno', nombre: 'dueño', x: -8.8, ancho: 6.4 },
  { cual: 'contador', nombre: 'contador', x: 0.9, ancho: 12.8 },
  { cual: 'recolector', nombre: 'recolector', x: 18.8, ancho: 22.8 },
] as const satisfies readonly { cual: Decide; nombre: string; x: number; ancho: number }[];

/** Lo que hay encima de cada placa: con qué se sabe que un objeto sobra. */
function encima(cual: Decide, x: number, estado: Estado): readonly Solido[] {
  const [alza, z] = [SUELO + 0.3, CABECERA.z - 1];
  const mas: Mas = { luz: luzDelEje(cual, estado), aparte: [0, 1, -1.5] };
  const pieza = cual;
  switch (cual) {
    case 'programa': {
      // Con `malloc`, una llamada por nodo. Con la arena, una sola asignación.
      const orden = pasoDe(estado)?.pieza === 'arena' ? ['usados', '= 0'] : ['free(n)'];
      return [
        caja('programa/hoja', pieza, [x, alza, z + 0.1], [6.2, 0.12, 3], 'papel', {
          ...mas,
          impresos: orden.map((texto, i) => letra(texto, 1.4, [0, (i - (orden.length - 1) / 2) * 1.45])),
        }),
      ];
    }
    case 'dueno':
      return [
        caja('dueno/llave', pieza, [x, alza, z], [2.6, 0.5, 2.6], 'papel', {
          ...mas,
          impresos: [letra('}', 1.9)],
        }),
      ];
    case 'contador':
      return [
        {
          ...mas,
          id: 'contador/rueda',
          pieza,
          forma: 'cilindro',
          en: [x, alza, z],
          mide: [2.7, 0.9, 2.7],
          material: 'cobre',
          impresos: [letra('0', 1.7)],
        },
      ];
    case 'recolector':
      return [
        {
          ...mas,
          id: 'recolector/lupa',
          pieza,
          forma: 'vaso',
          en: [x - 1, alza, z],
          mide: [2.8, 0.6, 2.8],
          pared: 0.35,
          material: 'estaño',
        },
        {
          ...mas,
          id: 'recolector/mango',
          pieza,
          forma: 'hilo',
          en: [x + 0.2, alza + 0.3, z + 0.5],
          hasta: [x + 2.4, alza + 0.3, z + 1.3],
          radio: 0.25,
          material: 'estaño',
        },
      ];
  }
}

const decide = (estado: Estado): readonly Solido[] =>
  DECIDEN.flatMap(({ cual, nombre, x, ancho }) => [
    caja(cual, cual, [x, 0, CABECERA.z], [ancho, SUELO + 0.3, CABECERA.hondo], 'carton', {
      luz: luzDelEje(cual, estado),
      aparte: [0, 0, -1.5],
      impresos: [letra(nombre, 1.48, [0, 1.5], interfaz)],
    }),
    ...encima(cual, x, estado),
  ]);

/** Una cinta de cada placa a cada una de las versiones en las que decide. Es de la versión, para que se vean juntas. */
const cintas = (estado: Estado): readonly Solido[] =>
  CUALES.map((cual) => {
    const { decide: quien, x, sale } = version(cual);
    const [desde, hasta] = [CABECERA.z + CABECERA.hondo / 2 - 0.1, CARRIL[sale] + 1];
    return caja(`cinta/${cual}`, cual, [x, SUELO, (desde + hasta) / 2], [1.1, 0.12, hasta - desde], 'cobre', {
      luz: pasoDe(estado)?.pieza === cual ? luzDelEje(quien, estado) : 0,
    });
  });

/* ---- De dónde sale el hueco ---- */

const FUENTE = { x: -22.8, ancho: 7.2 } as const;
const SISTEMA = { x: FUENTE.x, z: CABECERA.z } as const;
const IZQUIERDA = FUENTE.x + FUENTE.ancho / 2 + 0.5;

const carril = (cual: Sale, tono: number, estado: Estado): Solido =>
  caja(
    cual,
    cual,
    [(IZQUIERDA + DERECHA) / 2, 0, CARRIL[cual] + HONDO / 2],
    [DERECHA - IZQUIERDA, SUELO, HONDO],
    'carton',
    {
      luz: luzDelEje(cual, estado) * 0.4,
      tono,
    },
  );
const alPie = (cual: Sale, renglones: readonly string[], estado: Estado): Solido =>
  caja(`${cual}/letrero`, cual, [FUENTE.x, SUELO, CARRIL[cual] + 8.1], [FUENTE.ancho, 0.2, 3.4], 'papel', {
    luz: luzDelEje(cual, estado),
    impresos: renglones.map((texto, i) => letra(texto, 1.28, [0, -0.78 + i * 1.56], interfaz)),
  });

/** Tres huecos de distinto tamaño, y un hilo que va de uno al siguiente. */
function lista(estado: Estado): readonly Solido[] {
  const luz = luzDelEje('lista-de-huecos', estado);
  const z = CARRIL['lista-de-huecos'];
  const sueltos: readonly (readonly [dx: number, dz: number, ancho: number])[] = [
    [-1.7, 1.5, 2.8],
    [1.2, 3.2, 3.9],
    [-1.3, 4.9, 2.1],
  ];
  return [
    ...sueltos.map(([dx, dz, ancho], i) =>
      caja(
        `lista-de-huecos/${String(i)}`,
        'lista-de-huecos',
        [FUENTE.x + dx, SUELO, z + dz],
        [ancho, 0.35, 1.2],
        'plastico',
        { luz },
      ),
    ),
    ...sueltos.slice(1).flatMap(([dx, dz], i) => {
      const [antesX, antesZ] = sueltos[i] ?? [0, 0];
      return flecha(
        `lista-de-huecos/hilo/${String(i)}`,
        'lista-de-huecos',
        [FUENTE.x + antesX, SUELO + 0.35, z + antesZ],
        [FUENTE.x + dx, SUELO + 0.6, z + dz],
        { radio: 0.14, arco: 0.7 },
        { luz },
      );
    }),
    alPie('lista-de-huecos', ['lista de', 'huecos'], estado),
  ];
}

/** Lo ocupado, seguido, y una marca en el primer sitio libre. */
function siguiente(estado: Estado): readonly Solido[] {
  const luz = luzDelEje('siguiente-sitio', estado);
  const z = CARRIL['siguiente-sitio'];
  const enX = (i: number): number => FUENTE.x - 2.5 + i * 1.65;
  return [
    ...[0, 1, 2, 3].map((i) =>
      caja(
        `siguiente-sitio/${String(i)}`,
        'siguiente-sitio',
        [enX(i), SUELO, z + 3.6],
        [1.55, i < 3 ? 0.8 : 0.2, 2.6],
        i < 3 ? 'aluminio' : 'plastico',
        { luz },
      ),
    ),
    ...flecha(
      'siguiente-sitio/marca',
      'siguiente-sitio',
      [enX(0), SUELO + 0.8, z + 3],
      [enX(3), SUELO + 0.5, z + 3.2],
      { radio: 0.16, arco: 1.3 },
      { luz },
    ),
    alPie('siguiente-sitio', ['siguiente', 'sitio'], estado),
  ];
}

/** Un montón de páginas. Con Epsilon salen de aquí doce pisos. */
function sistema(estado: Estado): readonly Solido[] {
  const luz = pasoDe(estado)?.cambia === 'sistema' ? 1 : 0;
  const { x, z } = SISTEMA;
  return [
    ...[0, 1, 2, 3].map((i) =>
      caja(`sistema/${String(i)}`, 'sistema', [x, SUELO + i * 0.3, z - 0.9], [4.8, 0.26, 2.6], 'papel', {
        luz,
        tono: i % 2 === 0 ? 0 : -0.2,
        aparte: [0, 0.3 * i, -1.5],
        impresos: i === 3 ? [letra('4 KiB', 1.4)] : [],
      }),
    ),
    caja('sistema/letrero', 'sistema', [x, SUELO, z + 1.5], [6.6, 0.2, 1.8], 'papel', {
      luz,
      aparte: [0, 0, -1.5],
      impresos: [letra('sistema', 1.45, [0, 0], interfaz)],
    }),
  ];
}

const fuentes = (estado: Estado): readonly Solido[] => [
  // Las tres están en la misma placa, y de las dos de delante sale un carril.
  caja('hueco', 'hueco', [FUENTE.x, 0, 0.1], [FUENTE.ancho + 0.4, SUELO, 26], 'aluminio'),
  carril('lista-de-huecos', 0, estado),
  carril('siguiente-sitio', -0.18, estado),
  ...sistema(estado),
  ...lista(estado),
  ...siguiente(estado),
];

/* ---- De una versión a otra ---- */

/** Por dónde va el cable de cada paso. Entre dos vecinas, de nodo a nodo, y a la arena, por fuera del letrero. */
function camino(de: Cual, a: Cual): readonly [desde: V3, hasta: V3, arco: number] {
  const [x, otra] = [version(de).x, version(a).x];
  const [alto, medio] = [SUELO + 0.8, (cual: Cual): number => palabras(version(cual).nodo) * PALABRA * 0.5];
  if (a === 'arena')
    return [
      [x + 2.9, SUELO + 0.3, CARRIL['lista-de-huecos'] + 10],
      [otra + 0.7, alto + 0.6, enFilas(a, 0)],
      0.7,
    ];
  if (version(a).sale === 'lista-de-huecos')
    return [
      [x + 0.6 + medio(de), alto, enFilas(de, 1) + 0.35],
      [otra + 0.6 - medio(a), alto + 0.3, enFilas(a, 1) + 0.35],
      1.2,
    ];
  const borde = de === 'arena' ? 0.7 : 3.7;
  if (a === 'con-epsilon')
    return [
      [x + borde, SUELO + 0.4, enFilas(de, 3)],
      [otra - 3.5, SUELO + 0.7 + PISOS * PISO, enFilas(a, 3)],
      1.6,
    ];
  return [
    [x + borde, alto, enFilas(de, 2)],
    [sitioDelNodo(a, 2)[0] - medio(a) - 0.1, alto + 0.4, enFilas(a, 2)],
    de === 'arena' ? 2 : 1.2,
  ];
}

function cambio(estado: Estado): readonly Solido[] {
  const paso = pasoDe(estado);
  const viene = paso?.viene;
  if (paso === null || viene === undefined)
    return flecha('cambio', null, [version('malloc').x, 0.1, 0], [0, 0, 0], {
      tendida: false,
      material: 'laca',
    });
  const [desde, hasta, arco] = camino(viene, paso.pieza);
  return flecha('cambio', null, desde, hasta, { radio: 0.2, arco, material: 'laca' });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...fuentes(estado),
  ...decide(estado),
  ...cintas(estado),
  ...CUALES.flatMap((cual) => [...bandeja(cual, estado), ...nodos(cual, estado), ...letreros(cual, estado)]),
  ...cambio(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 60 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
