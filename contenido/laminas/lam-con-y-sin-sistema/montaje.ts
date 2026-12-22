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

export const REPOSO: EstadoDeLasDos = { ordenador: null, chip: null };

/** Por dónde va el programa en cada paso de los dos recorridos de la lámina. */
const POR_DONDE_VA: Readonly<Record<string, readonly EstadoDeLasDos[]>> = {
  'en-el-ordenador': ['disco', 'linux', 'cargador', 'programa'].map((parte) => ({
    ...REPOSO,
    ordenador: `ordenador/${parte}`,
  })),
  'en-el-chip': ['flash', 'dos-palabras', 'arranque', 'sram', 'main'].map((parte) => ({
    ...REPOSO,
    chip: `chip/${parte}`,
  })),
};

/** Cómo está en el paso `paso`, contado desde 0, de un recorrido de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): EstadoDeLasDos {
  const estado = POR_DONDE_VA[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`Las dos máquinas no tienen el paso ${paso} de «${recorrido}»`);
  return estado;
}

export const BYTES_DE_HOJA = 4096;
const GROSOR = 0.05;
const PASO = 0.06;
/** La cara de arriba de las dos bases. */
const SUELO = 0.5;
const FONDO = 5;
const GROSOR_DE_TARJETA = 0.3;
const LUZ = 0.6;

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
const FLASH = SUELO + altoDe(128 * 1024);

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

const monton = ({ pieza, bytes, en, material }: (typeof MONTONES)[number], encendido: boolean): Solido => ({
  id: `hojas-${pieza}`,
  pieza,
  forma: 'caja',
  en,
  mide: [6, GROSOR, FONDO],
  material,
  luz: encendido ? 1 : 0,
  copias: { cuantas: [1, hojasDe(bytes), 1], paso: [1, PASO, 1] },
});

const BASES: readonly Solido[] = [
  {
    id: 'ordenador',
    pieza: 'ordenador',
    forma: 'caja',
    en: [-14.5, 0, 1],
    mide: [18, 0.5, 16],
    material: 'laca',
    impresos: [{ texto: 'Tu ordenador', en: [2.6, 7], cuerpo: 0.9, tinta: 'claro' }],
  },
  {
    id: 'chip',
    pieza: 'chip',
    forma: 'caja',
    en: [13.5, 0, 1],
    mide: [18, 0.5, 16],
    material: 'laca',
    tono: 0.3,
    impresos: [{ texto: 'El chip', en: [2.6, 7], cuerpo: 0.9, tinta: 'claro' }],
  },
];

const turnoDe = (i: number): number => 1 - i / TARJETAS.length;

const tarjeta = ({ pieza, rotulo, en, sube }: Tarjeta, encendida: boolean, i: number): Solido => ({
  id: `tarjeta-${pieza}`,
  pieza,
  forma: 'caja',
  en,
  mide: [6, GROSOR_DE_TARJETA, FONDO],
  material: 'carton',
  tono: i % 2 === 0 ? 0 : -0.35,
  luz: encendida ? 1 : 0,
  aparte: [0, sube, 0],
  turno: turnoDe(i),
  impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 0.8 }],
});

/** La luz va por delante de la pila, a la altura de la pieza por la que va el programa, y sube con ella. */
function luzDe(maquina: string, pieza: string | null): readonly Solido[] {
  const i = TARJETAS.findIndex((una) => una.pieza === pieza);
  const suya = TARJETAS[i];
  const hojas = MONTONES.find((uno) => uno.pieza === pieza);
  const debajo = suya ?? hojas;
  if (debajo === undefined) return [];
  const [x, y, z] = debajo.en;
  const alto = hojas === undefined ? GROSOR_DE_TARJETA : altoDe(hojas.bytes);
  return [
    {
      id: `va-por-${maquina}`,
      forma: 'esfera',
      en: [x + 2.2, Math.max(SUELO, y + (alto - LUZ) / 2), z + FONDO / 2 + 0.1],
      mide: [LUZ, LUZ, LUZ],
      material: 'dato',
      luz: 1,
      ...(suya === undefined ? {} : { aparte: [0, suya.sube, 0], turno: turnoDe(i) }),
    },
  ];
}

export const montaje = ({ ordenador, chip }: EstadoDeLasDos): Montaje => {
  const va = (pieza: string): boolean => pieza === ordenador || pieza === chip;
  return {
    metros: 1e-2,
    pose: { mira: [-1, 15, 0], distancia: 104, grados: -18, altura: 20 },
    solidos: [
      ...BASES,
      ...MONTONES.map((uno) => monton(uno, va(uno.pieza))),
      ...TARJETAS.map((una, i) => tarjeta(una, va(una.pieza), i)),
      ...luzDe('el-ordenador', ordenador),
      ...luzDe('el-chip', chip),
    ],
  };
};
