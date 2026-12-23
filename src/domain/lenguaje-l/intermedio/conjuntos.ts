/** Operaciones de conjuntos que no cambian los que reciben. */
export type Conjunto<Dato> = ReadonlySet<Dato>;

export const union = <Dato>(uno: Conjunto<Dato>, otro: Conjunto<Dato>): Conjunto<Dato> => {
  if (otro.size === 0) return uno;
  return uno.size === 0 ? otro : new Set([...uno, ...otro]);
};
export const interseccion = <Dato>(uno: Conjunto<Dato>, otro: Conjunto<Dato>): Conjunto<Dato> =>
  new Set(Array.from(uno).filter((dato) => otro.has(dato)));
export const diferencia = <Dato>(uno: Conjunto<Dato>, otro: Conjunto<Dato>): Conjunto<Dato> =>
  new Set(Array.from(uno).filter((dato) => !otro.has(dato)));
export const mismosElementos = <Dato>(uno: Conjunto<Dato>, otro: Conjunto<Dato>): boolean =>
  uno.size === otro.size && Array.from(uno).every((dato) => otro.has(dato));
