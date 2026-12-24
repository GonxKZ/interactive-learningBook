/** Lo que llevan los cajones que el bucle no mira: un nombre, un cuadro, cuatro botes de pintura, un altavoz… */
import { letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

interface Trozo {
  readonly id: string;
  readonly forma?: 'caja' | 'cilindro' | 'esfera';
  /** Desde el centro de la tapa del cajón. */
  readonly en: V3;
  readonly mide: V3;
  readonly material: Material;
  readonly tono?: number;
  readonly giro?: V3;
  readonly escrito?: string;
}

/** Seis bloques de letras. Todas las chispas se llaman igual. */
const nombre: readonly Trozo[] = ['c', 'h', 'i', 's', 'p', 'a'].map((una, i) => ({
  id: `letra-${String(i)}`,
  en: [(i - 2.5) * 1.95, 0, i % 2 === 0 ? 0.06 : -0.08],
  mide: [1.5, 0.75, 1.5],
  material: i % 2 === 0 ? 'electrodo' : 'papel',
  tono: -0.05,
  giro: [0, [7, -5, 9, -8, 4, -10][i] ?? 0, 0],
  escrito: una,
}));

/** Un cuadro recostado, con tres chispas pintadas. */
const textura: readonly Trozo[] = [
  { id: 'marco', en: [0, 0.12, 0.35], mide: [3, 0.16, 2], material: 'oro', tono: -0.2, giro: [38, 0, 0] },
  { id: 'lienzo', en: [0, 0.22, 0.42], mide: [2.6, 0.12, 1.62], material: 'silicio', giro: [38, 0, 0] },
  ...[
    [-0.7, 0.62, 0.22],
    [0.1, 1.02, 0.34],
    [0.75, 0.66, 0.18],
  ].map(([x = 0, y = 0, lado = 0], i): Trozo => ({
    id: `chispa-${String(i)}`,
    forma: 'esfera',
    en: [x, y, 1.02 - y * 0.98],
    mide: [lado, lado, lado],
    material: 'oro',
    tono: 0.5,
  })),
];

/** Rojo, verde, azul y cuánto se transparenta. */
const color: readonly Trozo[] = (
  [
    ['cobre', 0],
    ['laca', 0.5],
    ['silicio', 0.4],
    ['papel', 0],
  ] as const
).flatMap(([material, tono], i): readonly Trozo[] => {
  const x = (i - 1.5) * 1.92;
  return [
    { id: `bote-${String(i)}`, forma: 'cilindro', en: [x, 0, 0], mide: [1.5, 0.95, 1.5], material: 'estaño' },
    {
      id: `borde-${String(i)}`,
      forma: 'cilindro',
      en: [x, 0.9, 0],
      mide: [1.6, 0.1, 1.6],
      material: 'aluminio',
    },
    {
      id: `pintura-${String(i)}`,
      forma: 'cilindro',
      en: [x, 0.97, 0],
      mide: [1.3, 0.06, 1.3],
      material,
      tono,
    },
  ];
});

/** El altavoz del sonido, la regla del tamaño y el volante del giro. */
const choque: readonly Trozo[] = [
  { id: 'altavoz', en: [-2.5, 0, -0.2], mide: [2.1, 1.35, 1], material: 'plastico', tono: 0.25 },
  {
    id: 'cono',
    forma: 'cilindro',
    en: [-2.5, 0.62, 0.26],
    mide: [1.05, 0.12, 1.05],
    material: 'aluminio',
    giro: [90, 0, 0],
  },
  {
    id: 'cupula',
    forma: 'esfera',
    en: [-2.5, 0.42, 0.34],
    mide: [0.42, 0.4, 0.3],
    material: 'plastico',
    tono: 0.4,
  },
  { id: 'regla', en: [0.1, 0, 0], mide: [1.8, 0.14, 0.7], material: 'electrodo', giro: [0, 14, 0] },
  ...[-0.6, -0.2, 0.2, 0.6].map((x, i): Trozo => ({
    id: `raya-${String(i)}`,
    en: [0.1 + x, 0.14, -0.16 - x * 0.25],
    mide: [0.05, 0.02, 0.3],
    material: 'plastico',
    giro: [0, 14, 0],
  })),
  { id: 'eje', forma: 'cilindro', en: [2.5, 0, 0], mide: [0.3, 0.55, 0.3], material: 'plastico', tono: 0.2 },
  {
    id: 'volante',
    forma: 'cilindro',
    en: [2.5, 0.5, 0],
    mide: [1.7, 0.18, 1.7],
    material: 'aluminio',
    tono: -0.1,
  },
  { id: 'pomo', forma: 'cilindro', en: [2.98, 0.66, 0.3], mide: [0.3, 0.4, 0.3], material: 'cobre' },
];

/** Un reloj de arena. */
const dura: readonly Trozo[] = [
  { id: 'base', forma: 'cilindro', en: [0, 0, 0], mide: [1.3, 0.14, 1.3], material: 'oro', tono: -0.2 },
  { id: 'abajo', forma: 'esfera', en: [0, 0.12, 0], mide: [0.95, 0.72, 0.95], material: 'electrodo' },
  { id: 'arriba', forma: 'esfera', en: [0, 0.76, 0], mide: [0.95, 0.72, 0.95], material: 'oxido', tono: 0.4 },
  { id: 'tapa', forma: 'cilindro', en: [0, 1.44, 0], mide: [1.3, 0.14, 1.3], material: 'oro', tono: -0.2 },
  {
    id: 'varilla-0',
    forma: 'cilindro',
    en: [-0.54, 0.1, 0],
    mide: [0.1, 1.4, 0.1],
    material: 'oro',
    tono: -0.2,
  },
  {
    id: 'varilla-1',
    forma: 'cilindro',
    en: [0.54, 0.1, 0],
    mide: [0.1, 1.4, 0.1],
    material: 'oro',
    tono: -0.2,
  },
];

const TRASTOS = { nombre, textura, color, choque, dura } as const;
export type ConTrasto = keyof typeof TRASTOS;

export const trasto = (
  id: string,
  pieza: string,
  cual: ConTrasto,
  en: V3,
  mas: Mas = {},
): readonly Solido[] =>
  TRASTOS[cual].map(
    ({ id: suyo, forma = 'caja', en: [x, y, z], mide, material, tono = 0, giro, escrito }) => ({
      id: `${id}/${suyo}`,
      pieza,
      forma,
      en: [en[0] + x, en[1] + y, en[2] + z],
      mide,
      material,
      tono,
      ...(giro !== undefined && { giro }),
      ...(escrito !== undefined && { impresos: [letra(escrito, 1.2)] }),
      ...mas,
    }),
  );
