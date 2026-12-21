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
/** Llega, se pasa un poco y se asienta: el papel que se pone de pie. */
export const conRebote = (a: number, b: number, t: number): number => {
  const u = limitar((t - a) / (b - a));
  return u >= 1 ? 1 : 1 - Math.exp(-5.2 * u) * Math.cos(u * 7.4) * (1 - u ** 6);
};

const RAD = Math.PI / 180;

/**
 * Un panel que gira sobre su borde de abajo, con todo lo que lleva pegado. Los sólidos se describen con el
 * panel de pie; con `grados` 90 queda tumbado hacia quien mira.
 */
export function abatir(bisagra: V3, grados: number, solidos: readonly Caja[]): readonly Caja[] {
  if (grados === 0) return solidos;
  const c = Math.cos(grados * RAD),
    s = Math.sin(grados * RAD);
  const gira = ([x, y, z]: V3): V3 => [x, y * c - z * s, y * s + z * c];
  return solidos.map((solido) => {
    const d = gira([solido.en[0] - bisagra[0], solido.en[1] - bisagra[1], solido.en[2] - bisagra[2]]);
    const [gx, gy, gz] = solido.giro ?? [0, 0, 0];
    return {
      ...solido,
      en: [bisagra[0] + d[0], bisagra[1] + d[1], bisagra[2] + d[2]],
      giro: [gx + grados, gy, gz],
      ...(solido.copias !== undefined && { copias: { ...solido.copias, paso: gira(solido.copias.paso) } }),
    };
  });
}

/** Ruido repetible entre 0 y 1: el mismo armario lleva siempre los mismos servidores. */
export const azar = (n: number): number => {
  let x = Math.imul(n + 0x9e37, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
};
