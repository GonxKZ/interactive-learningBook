import type { Nodo } from './arbol.ts';

/** Un valor es un árbol que ya no se puede reducir, como `7` o `cierto`. */
const VALORES = ['entero', 'real', 'bool', 'texto'];
export const esValor = ({ clase }: Nodo): boolean =>
  VALORES.includes(clase);

export const crea = (
  clase: string,
  texto: string,
  ...hijos: Nodo[]
): Nodo => ({
  clase,
  texto,
  sitio: { linea: 0, columna: 0 },
  hijos,
});
export const entero = (n: bigint): Nodo => crea('entero', String(n));
export const bool = (si: boolean): Nodo =>
  crea('bool', si ? 'cierto' : 'falso');

/** Lo que puede pasar en lugar de dar un valor. */
export type Fallo = 'desbordamiento' | 'division-por-cero';
const cabe = (n: bigint): Nodo | Fallo =>
  BigInt.asIntN(64, n) === n ? entero(n) : 'desbordamiento';

// region: cuenta
/** Lo que da una cuenta de L, o `undefined` si no hay regla para ella. */
export function cuenta(
  signo: string,
  a: Nodo,
  b: Nodo,
): Nodo | Fallo | undefined {
  if (a.clase !== b.clase) return undefined;
  if (signo === '==') return bool(a.texto === b.texto);
  if (signo === '!=') return bool(a.texto !== b.texto);
  if (a.clase !== 'entero') return undefined;
  const [x, y] = [BigInt(a.texto), BigInt(b.texto)];
  if (signo === '+') return cabe(x + y);
  if (signo === '-') return cabe(x - y);
  if (signo === '*') return cabe(x * y);
  if (signo === '<') return bool(x < y);
  if (signo === '<=') return bool(x <= y);
  if (signo === '>') return bool(x > y);
  if (signo === '>=') return bool(x >= y);
  if (signo !== '/' && signo !== '%') return undefined;
  if (y === 0n) return 'division-por-cero';
  return cabe(signo === '/' ? x / y : x % y);
}
// endregion
