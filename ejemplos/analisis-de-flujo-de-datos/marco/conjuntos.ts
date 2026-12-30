// Conjuntos de nombres.
export type Conjunto = ReadonlySet<string>;

export const VACIO: Conjunto = new Set();

export const une = (a: Conjunto, b: Conjunto): Conjunto => a.union(b);
export const corta = (a: Conjunto, b: Conjunto): Conjunto =>
  a.intersection(b);
export const iguales = (a: Conjunto, b: Conjunto): boolean =>
  a.size === b.size && a.isSubsetOf(b);
export const escribe = (a: Conjunto): string =>
  [...a].toSorted((x, y) => x.localeCompare(y, 'es')).join(', ') || '·';
