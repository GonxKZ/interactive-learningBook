/**
 * Dos máquinas, una al lado de otra, con las memorias a la misma escala.
 *
 * Una hoja son 4 KiB. El ejecutable de Linux son 4 hojas y su biblioteca de C, 535. La flash entera del chip son 32 y
 * su SRAM, 2. Lo que no se mide en bytes (Linux, el cargador, el arranque) es una tarjeta. La luz va por donde va el
 * programa, desde que empieza hasta `main`.
 */
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface EstadoDeLasDos {
  /** La pieza por la que va cada máquina, o `null` si no ha empezado. */
  readonly ordenador: string | null;
  readonly chip: string | null;
}

export const BYTES_DE_HOJA = 4096;
const GROSOR = 0.05;
const PASO = 0.06;

/** Cuántos bytes hay en cada montón de hojas. */
export const MONTONES = [
  { pieza: 'ordenador/disco', bytes: 15_960, en: [-19, 0.5, 5], material: 'papel' },
  { pieza: 'ordenador/biblioteca', bytes: 2_190_608, en: [-19, 0.5, -3], material: 'papel' },
  { pieza: 'chip/flash', bytes: 128 * 1024, en: [9, 0.5, -3], material: 'silicio' },
  { pieza: 'chip/sram', bytes: 8 * 1024, en: [9, 0.5, 5], material: 'silicio' },
] as const satisfies readonly {
  readonly pieza: string;
  readonly bytes: number;
  readonly en: V3;
  readonly material: Material;
}[];

export const hojasDe = (bytes: number): number => Math.ceil(bytes / BYTES_DE_HOJA);
const altoDe = (bytes: number): number => hojasDe(bytes) * PASO;
const FLASH = 0.5 + altoDe(128 * 1024);

interface Tarjeta {
  readonly pieza: string;
  readonly rotulo: string;
  readonly en: V3;
  readonly sube: number;
}

/** Lo que no se mide en bytes, apilado en el orden en que se apoya. */
const TARJETAS: readonly Tarjeta[] = [
  { pieza: 'ordenador/mmu', rotulo: 'MMU', en: [-10, 0.5, 0], sube: 2 },
  { pieza: 'ordenador/linux', rotulo: 'Linux', en: [-10, 1.1, 0], sube: 6 },
  { pieza: 'ordenador/cargador', rotulo: 'Cargador', en: [-10, 1.7, 0], sube: 10 },
  { pieza: 'ordenador/programa', rotulo: 'Programa', en: [-10, 2.3, 0], sube: 14 },
  { pieza: 'chip/perifericos', rotulo: 'Periféricos', en: [18, 0.5, 5], sube: 2 },
  { pieza: 'chip/mpu', rotulo: 'MPU', en: [18, 0.5, -3], sube: 2 },
  { pieza: 'chip/dos-palabras', rotulo: 'Dos palabras', en: [9, FLASH, -3], sube: 3 },
  { pieza: 'chip/arranque', rotulo: 'Arranque', en: [9, FLASH + 0.35, -3], sube: 6 },
  { pieza: 'chip/ayudas', rotulo: 'Ayudas', en: [9, FLASH + 0.7, -3], sube: 9 },
  { pieza: 'chip/main', rotulo: 'main', en: [9, FLASH + 1.05, -3], sube: 12 },
];

const montones: readonly Solido[] = MONTONES.map(({ pieza, bytes, en, material }) => ({
  id: `hojas-${pieza}`,
  pieza,
  forma: 'caja',
  en,
  mide: [6, GROSOR, 5],
  material,
  copias: { cuantas: [1, hojasDe(bytes), 1], paso: [1, PASO, 1] },
}));

const BASES: readonly Solido[] = [
  {
    id: 'ordenador',
    pieza: 'ordenador',
    forma: 'caja',
    en: [-14.5, 0, 1],
    mide: [18, 0.5, 16],
    material: 'laca',
    impresos: [{ texto: 'Tu ordenador', en: [0, 7], cuerpo: 0.9, tinta: 'claro' }],
  },
  {
    id: 'chip',
    pieza: 'chip',
    forma: 'caja',
    en: [13.5, 0, 1],
    mide: [18, 0.5, 16],
    material: 'laca',
    tono: 0.3,
    impresos: [{ texto: 'El chip', en: [0, 7], cuerpo: 0.9, tinta: 'claro' }],
  },
];

const turnoDe = (i: number): number => 1 - i / TARJETAS.length;

const tarjeta = ({ pieza, rotulo, en, sube }: Tarjeta, encendida: boolean, i: number): Solido => ({
  id: `tarjeta-${pieza}`,
  pieza,
  forma: 'caja',
  en,
  mide: [6, 0.3, 5],
  material: 'carton',
  tono: i % 2 === 0 ? 0 : -0.35,
  luz: encendida ? 1 : 0,
  aparte: [0, sube, 0],
  turno: turnoDe(i),
  impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 0.8 }],
});

/** Dónde está la luz de una máquina: encima de la pieza por la que va, o apagada en su base. Sube con su tarjeta. */
function donde(pieza: string | null, base: V3): Pick<Solido, 'en' | 'luz' | 'aparte' | 'turno'> {
  const i = TARJETAS.findIndex((una) => una.pieza === pieza);
  const suya = TARJETAS[i];
  if (suya !== undefined) {
    const { en, sube } = suya;
    return { en: [en[0] + 2.4, en[1] + 0.3, en[2] + 1.8], luz: 1, aparte: [0, sube, 0], turno: turnoDe(i) };
  }
  const monton = MONTONES.find((uno) => uno.pieza === pieza);
  if (monton === undefined) return { en: base, luz: 0 };
  const [x, y, z] = monton.en;
  return { en: [x + 2.4, y + altoDe(monton.bytes), z + 1.8], luz: 1 };
}

export const montaje = ({ ordenador, chip }: EstadoDeLasDos): Montaje => ({
  metros: 1e-2,
  pose: { mira: [0, 8, 0], distancia: 66, grados: -18, altura: 24 },
  solidos: [
    ...BASES,
    ...montones,
    ...TARJETAS.map((una, i) => tarjeta(una, una.pieza === ordenador || una.pieza === chip, i)),
    ...(
      [
        ['va-por-el-ordenador', donde(ordenador, [-7, 0.5, 7])],
        ['va-por-el-chip', donde(chip, [21, 0.5, 7])],
      ] as const
    ).map(([id, sitio]): Solido => ({
      id,
      forma: 'esfera',
      mide: [0.6, 0.6, 0.6],
      material: 'dato',
      ...sitio,
    })),
  ],
});
