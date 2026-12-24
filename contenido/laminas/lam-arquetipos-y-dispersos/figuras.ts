/** Las seis cosas del mundo, en pequeño: un árbol, dos duendes, un barril, un tonel y una flecha. */
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const ARBOL = 0;
export const BARRIL = 2;
export const TONEL = 4;
export const FLECHA = 5;

interface Trozo {
  readonly id: string;
  readonly forma: 'caja' | 'cilindro' | 'esfera';
  /** Desde el centro del pie de la figura. */
  readonly en: V3;
  readonly mide: V3;
  readonly material: Material;
  readonly tono?: number;
  readonly giro?: V3;
}

const redondo = (
  id: string,
  y: number,
  ancho: number,
  alto: number,
  material: Material,
  tono = 0,
): Trozo => ({
  id,
  forma: 'cilindro',
  en: [0, y, 0],
  mide: [ancho, alto, ancho],
  material,
  tono,
});

/** Un abeto de discos, como los de madera. */
const arbol: readonly Trozo[] = [
  redondo('tronco', 0, 0.3, 0.4, 'carton', -0.3),
  redondo('copa-0', 0.35, 1.45, 0.34, 'laca', 0.35),
  redondo('copa-1', 0.69, 1.12, 0.34, 'laca', 0.45),
  redondo('copa-2', 1.03, 0.78, 0.34, 'laca', 0.55),
  redondo('copa-3', 1.37, 0.42, 0.34, 'laca', 0.65),
];

const barril: readonly Trozo[] = [
  redondo('pie', 0, 1.06, 0.3, 'electrodo', -0.35),
  redondo('panza', 0.3, 1.24, 0.72, 'electrodo', -0.2),
  redondo('boca', 1.02, 1.06, 0.3, 'electrodo', -0.35),
  redondo('aro-0', 0.24, 1.3, 0.12, 'tungsteno', -0.1),
  redondo('aro-1', 0.96, 1.3, 0.12, 'tungsteno', -0.1),
];

/** Tumbado, con la tapa hacia quien mira. Más gordo que el barril y sobre dos calzos. */
const tumbado = (
  id: string,
  z: number,
  ancho: number,
  largo: number,
  material: Material,
  tono = 0,
): Trozo => ({
  id,
  forma: 'cilindro',
  en: [0, 0.82, z],
  mide: [ancho, largo, ancho],
  material,
  tono,
  giro: [90, 0, 0],
});
const tonel: readonly Trozo[] = [
  tumbado('cuerpo', -0.72, 1.42, 1.4, 'carton', -0.25),
  tumbado('aro-0', -0.5, 1.5, 0.16, 'tungsteno', -0.1),
  tumbado('aro-1', 0.3, 1.5, 0.16, 'tungsteno', -0.1),
  tumbado('tapa', 0.6, 1.16, 0.12, 'electrodo', -0.05),
  { id: 'calzo-0', forma: 'caja', en: [-0.5, 0, 0], mide: [0.3, 0.34, 1.3], material: 'carton', tono: -0.4 },
  { id: 'calzo-1', forma: 'caja', en: [0.5, 0, 0], mide: [0.3, 0.34, 1.3], material: 'carton', tono: -0.4 },
];

const duende: readonly Trozo[] = [
  redondo('cuerpo', 0, 0.78, 0.62, 'carton', -0.15),
  redondo('cinto', 0.2, 0.84, 0.12, 'plastico', 0.1),
  { id: 'cabeza', forma: 'esfera', en: [0, 0.52, 0], mide: [0.98, 0.9, 0.92], material: 'laca', tono: 0.6 },
  {
    id: 'oreja-0',
    forma: 'esfera',
    en: [-0.66, 0.9, 0],
    mide: [0.86, 0.3, 0.2],
    material: 'laca',
    tono: 0.5,
    giro: [0, 0, -24],
  },
  {
    id: 'oreja-1',
    forma: 'esfera',
    en: [0.66, 0.9, 0],
    mide: [0.86, 0.3, 0.2],
    material: 'laca',
    tono: 0.5,
    giro: [0, 0, 24],
  },
  { id: 'ojo-0', forma: 'esfera', en: [-0.2, 0.92, 0.38], mide: [0.22, 0.24, 0.14], material: 'papel' },
  { id: 'ojo-1', forma: 'esfera', en: [0.2, 0.92, 0.38], mide: [0.22, 0.24, 0.14], material: 'papel' },
];

const flecha: readonly Trozo[] = [
  {
    id: 'asta',
    forma: 'caja',
    en: [0, 0.55, 0],
    mide: [1.7, 0.13, 0.13],
    material: 'electrodo',
    giro: [0, 0, 22],
  },
  {
    id: 'punta',
    forma: 'caja',
    en: [0.84, 0.86, 0],
    mide: [0.4, 0.14, 0.4],
    material: 'aluminio',
    giro: [0, 45, 22],
  },
  {
    id: 'pluma-0',
    forma: 'caja',
    en: [-0.68, 0.28, 0],
    mide: [0.5, 0.06, 0.56],
    material: 'papel',
    giro: [0, 0, 22],
  },
  {
    id: 'pluma-1',
    forma: 'caja',
    en: [-0.68, 0.06, 0],
    mide: [0.5, 0.52, 0.06],
    material: 'papel',
    giro: [0, 0, 22],
  },
  {
    id: 'poste',
    forma: 'cilindro',
    en: [0, 0, 0],
    mide: [0.18, 0.55, 0.18],
    material: 'plastico',
    tono: 0.2,
  },
];

const FIGURAS: Readonly<Record<number, readonly Trozo[]>> = {
  [ARBOL]: arbol,
  1: duende,
  [BARRIL]: barril,
  3: duende,
  [TONEL]: tonel,
  [FLECHA]: flecha,
};

/** Lo justo para que ninguna tape el número de la de detrás. */
const ESCALA = 0.9;
const aEscala = ([x, y, z]: V3): V3 => [x * ESCALA, y * ESCALA, z * ESCALA];

/** La figura de una entidad, de pie en `en`. Cada trozo se llama `id/…`, y así vuelan todos juntos. */
export const figura = (id: string, pieza: string, quien: number, en: V3, mas: Mas = {}): readonly Solido[] =>
  (FIGURAS[quien] ?? []).map(({ id: suyo, forma, en: suyoEn, mide, material, tono = 0, giro }) => {
    const [x, y, z] = aEscala(suyoEn);
    return {
      id: `${id}/${suyo}`,
      pieza,
      forma,
      en: [en[0] + x, en[1] + y, en[2] + z],
      mide: aEscala(mide),
      material,
      tono,
      ...(giro !== undefined && { giro }),
      ...mas,
    };
  });
