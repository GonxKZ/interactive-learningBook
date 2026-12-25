import type { Copias, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Caja = Extract<Solido, { forma: 'caja' | 'cilindro' | 'esfera' }>;
type Extra = Partial<Omit<Caja, 'id' | 'en' | 'mide' | 'material' | 'forma'>>;

export const caja = (id: string, en: V3, mide: V3, material: Material, extra: Extra = {}): Caja => ({
  id,
  forma: 'caja',
  en,
  mide,
  material,
  ...extra,
});
export const cilindro = (id: string, en: V3, mide: V3, material: Material, extra: Extra = {}): Caja => ({
  id,
  forma: 'cilindro',
  en,
  mide,
  material,
  ...extra,
});
export const esfera = (id: string, en: V3, mide: V3, material: Material, extra: Extra = {}): Caja => ({
  id,
  forma: 'esfera',
  en,
  mide,
  material,
  ...extra,
});
export const enFila = (cuantas: V3, paso: V3): Copias => ({ cuantas, paso });

export const limitar = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
/** De 0 a 1 entre `a` y `b`, saliendo y llegando despacio. */
export const tramo = (a: number, b: number, t: number): number => {
  const u = limitar((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/**
 * Repite lo último que ha dado mientras se le pregunte lo mismo. Si le llega la lista de la imagen anterior, el motor sabe
 * sin mirarla que nada ha cambiado.
 */
export function recordando<Estado, Respuesta>(
  clave: (estado: Estado) => string,
  hacer: (estado: Estado) => Respuesta,
): (estado: Estado) => Respuesta {
  let ultima: { readonly clave: string; readonly dada: Respuesta } | null = null;
  return (estado) => {
    const suya = clave(estado);
    if (ultima?.clave !== suya) ultima = { clave: suya, dada: hacer(estado) };
    return ultima.dada;
  };
}
/** Ruido repetible entre 0 y 1: el mismo armario lleva siempre los mismos servidores. */
export const azar = (n: number): number => {
  let x = Math.imul(n + 0x9e37, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
};
