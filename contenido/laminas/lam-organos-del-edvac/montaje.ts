/**
 * Los órganos del informe de 1945, puestos alrededor de la memoria.
 *
 * La memoria tiene sus 8192 palabras: 64 por 128. Que las órdenes estén juntas al principio y los números detrás es
 * del dibujo. De las dos palabras que salen aparte se ven las 32 cifras, con la primera a la izquierda.
 */
import { cable } from '#dominio/circuitos/en-relieve.ts';
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const PALABRAS = { ancho: 64, fondo: 128 } as const;
export const BITS = 32;

const CAMINOS = ['r-i', 'i-m', 'm-cc', 'm-ca', 'cc-ca', 'ca-m', 'm-o', 'o-r'] as const;
export type Camino = (typeof CAMINOS)[number];

export interface Estado {
  /** Por dónde va algo en este momento. */
  readonly por: readonly Camino[];
  /** Si el problema ya está dentro. Hasta entonces la memoria está vacía. */
  readonly cargada: boolean;
}

export const REPOSO: Estado = { por: [], cargada: false };

/** Un estado por cada paso escrito en la lámina. */
export const PASOS = {
  'un-problema': [
    REPOSO,
    { por: ['r-i', 'i-m'], cargada: true },
    { por: [], cargada: true },
    { por: ['m-cc'], cargada: true },
    { por: ['cc-ca', 'm-ca', 'ca-m'], cargada: true },
    { por: ['m-o', 'o-r'], cargada: true },
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/** Las órdenes ocupan las primeras filas de la memoria del dibujo. */
const FILAS_DE_ORDENES = 24;

/** La primera cifra de cada palabra: un 1 en las órdenes y un 0 en los números. */
const PRIMERAS_CIFRAS = Uint8Array.from({ length: PALABRAS.ancho * PALABRAS.fondo }, (_, i) =>
  i < PALABRAS.ancho * FILAS_DE_ORDENES ? 255 : 0,
);
const SIN_CARGAR = new Uint8Array(PALABRAS.ancho * PALABRAS.fondo);

const PASO = { x: 0.3, z: 0.15 } as const;
const M: V3 = [0, 0, 0];
const CABLE = 0.7;
const alto = ([x, z]: Punto): V3 => [x, CABLE, z];

interface Organo {
  readonly pieza: 'ca' | 'cc' | 'i' | 'o';
  readonly rotulo: string;
  readonly en: Punto;
  readonly mide: V3;
  readonly aparte: V3;
}

const ORGANOS: readonly Organo[] = [
  { pieza: 'i', rotulo: 'I', en: [-17, -5], mide: [4, 2.2, 6], aparte: [-1, 1.5, 0] },
  { pieza: 'o', rotulo: 'O', en: [-17, 5], mide: [4, 2.2, 6], aparte: [-1, 1.5, 0] },
  { pieza: 'cc', rotulo: 'CC', en: [18, -5.5], mide: [6, 3, 6.5], aparte: [2.2, 0.8, -1] },
  { pieza: 'ca', rotulo: 'CA', en: [18, 5.5], mide: [6, 3, 6.5], aparte: [2.2, 0.8, 1] },
];

const organos: readonly Solido[] = ORGANOS.map(({ pieza, rotulo, en: [x, z], mide, aparte }) => ({
  id: pieza,
  pieza,
  forma: 'caja',
  en: [x, 0, z],
  mide,
  material: 'carton',
  impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 2.2 }],
  aparte,
  turno: 0.7,
}));

/** Un montón de tarjetas y una bobina de cinta: el sitio de fuera en el que está escrito el problema. */
const DE_FUERA: readonly Solido[] = [
  ...Array.from({ length: 7 }, (_, i): Solido => ({
    id: `tarjeta-${i}`,
    pieza: 'r',
    forma: 'hoja',
    en: [-28 + (i % 2) * 0.25, i * 0.28, -4 + (i % 3) * 0.2],
    grosor: 0.12,
    hoja: {
      contorno: [
        [-3.2, -1.6],
        [3.7, -1.6],
        [3.7, 1.6],
        [-3.7, 1.6],
        [-3.7, -1.1],
      ],
      // Los agujeros de cada tarjeta, en columnas distintas.
      huecos: [-2.6, -1.4, -0.2, 1, 2.2].map((x, columna) => {
        const z = ((i + columna * 2) % 5) * 0.55 - 1.1;
        return [
          [x, z - 0.2],
          [x + 0.25, z - 0.2],
          [x + 0.25, z + 0.2],
          [x, z + 0.2],
        ] as const;
      }),
    },
    material: 'papel',
    aparte: [-0.5, i * 0.9, -1],
    turno: 1,
  })),
  {
    id: 'bobina',
    pieza: 'r',
    forma: 'cilindro',
    en: [-28, 0, 5],
    mide: [6, 1.4, 6],
    material: 'papel',
    tono: -0.15,
    aparte: [-0.5, 1, 1],
    turno: 1,
  },
  {
    id: 'bobina-eje',
    pieza: 'r',
    forma: 'cilindro',
    en: [-28, 0, 5],
    mide: [1.6, 1.9, 1.6],
    material: 'aluminio',
    aparte: [-0.5, 1, 1],
    turno: 1,
  },
];

const RECORRIDO: Readonly<
  Record<Camino, { readonly de: DeQuien['pieza'] & string; readonly puntos: readonly Punto[] }>
> = {
  'r-i': {
    de: 'r',
    puntos: [
      [-24, -4.5],
      [-19, -4.5],
    ],
  },
  'i-m': {
    de: 'i',
    puntos: [
      [-15, -5],
      [-10, -5],
    ],
  },
  'm-cc': {
    de: 'm',
    puntos: [
      [10, -5.5],
      [15, -5.5],
    ],
  },
  'm-ca': {
    de: 'm',
    puntos: [
      [10, 4.5],
      [15, 4.5],
    ],
  },
  'cc-ca': {
    de: 'cc',
    puntos: [
      [18, -2.2],
      [18, 2.2],
    ],
  },
  'ca-m': {
    de: 'ca',
    puntos: [
      [15, 6.8],
      [10, 6.8],
    ],
  },
  'm-o': {
    de: 'm',
    puntos: [
      [-10, 5],
      [-15, 5],
    ],
  },
  'o-r': {
    de: 'o',
    puntos: [
      [-19, 5],
      [-25, 5],
    ],
  },
};

/** Una palabra ampliada: 32 casillas, con la primera un poco separada y en alto. */
function palabra(id: 'm/numero' | 'm/orden', x: number, primera: 0 | 1, cargada: boolean): readonly Solido[] {
  const quien = { pieza: id, material: 'papel', aparte: [0, 7, 0], turno: 0 } as const;
  const [y, z, ancho] = [3.4, id === 'm/orden' ? -6.8 : 3, 0.5];
  return [
    {
      ...quien,
      id: `${id}-primera`,
      forma: 'caja',
      en: [x - (ancho * BITS) / 2, y + 0.25, z],
      mide: [ancho * 0.9, 0.8, 1.6],
      luz: cargada ? primera : 0,
      impresos: [
        { texto: cargada ? String(primera) : '', en: [0, 0], cuerpo: 0.55, tinta: 'acento', letra: 'codigo' },
      ],
    },
    {
      ...quien,
      id: `${id}-resto`,
      forma: 'caja',
      en: [x - (ancho * BITS) / 2 + ancho * 1.3, y, z],
      mide: [ancho * 0.86, 0.5, 1.6],
      copias: { cuantas: [BITS - 1, 1, 1], paso: [ancho, 1, 1] },
    },
  ];
}

export function montaje(estado: Estado): Montaje {
  const { cargada, por } = estado;
  return {
    metros: 0.05,
    pose: { mira: [-4.6, 1.5, -0.2], distancia: 104, grados: -20, altura: 44 },
    solidos: [
      {
        id: 'mesa',
        forma: 'caja',
        en: [-4, -0.4, 0],
        mide: [66, 0.4, 28],
        material: 'papel',
      },
      {
        id: 'm-armazon',
        pieza: 'm',
        forma: 'caja',
        en: M,
        mide: [20.4, 0.5, 20.4],
        material: 'carton',
        tono: -0.3,
      },
      {
        id: 'm-palabras',
        pieza: 'm',
        forma: 'caja',
        en: [-(PASO.x * (PALABRAS.ancho - 1)) / 2, 0.5, -(PASO.z * (PALABRAS.fondo - 1)) / 2],
        mide: [PASO.x * 0.8, 0.45, PASO.z * 0.7],
        material: 'papel',
        copias: {
          cuantas: [PALABRAS.ancho, 1, PALABRAS.fondo],
          paso: [PASO.x, 1, PASO.z],
          luces: cargada ? PRIMERAS_CIFRAS : SIN_CARGAR,
          edicion: cargada ? 1 : 0,
        },
        aparte: [0, 3, 0],
        turno: 0.4,
      },
      ...palabra('m/orden', 0.5, 1, cargada),
      ...palabra('m/numero', 0.5, 0, cargada),
      ...organos,
      ...DE_FUERA,
      ...CAMINOS.flatMap((camino) => {
        const { de, puntos } = RECORRIDO[camino];
        return cable(
          `camino-${camino}`,
          puntos.map(alto),
          por.includes(camino) ? 1 : 0,
          { pieza: de },
          {
            radio: 0.28,
            arco: 0.5,
          },
        );
      }),
    ],
  };
}
