/** De qué lista se parte, y en qué casilla se pone el pivote para cada manera de partir. */
export type Manera =
  /** Lomuto con su `if`, contando lo que falla el adivino. */
  | 'con-salto'
  /** Lomuto cambiando siempre los dos números. */
  | 'sin-salto'
  /** Lomuto a secas, para contar solo los intercambios. */
  | 'lomuto'
  | 'hoare';
export type Orden = 'como-viene' | 'en-orden' | 'al-reves';

/** Los doce números del capítulo. */
export const DEL_CAPITULO: readonly number[] = [31, 7, 60, 12, 45, 28, 50, 3, 40, 18, 22, 30];
/** Del 1 al 20, barajados. */
export const VEINTE: readonly number[] = [
  ...[13, 4, 18, 7, 1, 16, 10, 20, 3, 12],
  ...[8, 15, 5, 19, 2, 11, 17, 6, 14, 9],
];

const deMenorAMayor = (numeros: readonly number[]): readonly number[] =>
  numeros.toSorted((uno, otro) => uno - otro);

/** Cuántos hay menores que el pivote. */
export const menoresQue = (numeros: readonly number[], pivote: number): number =>
  numeros.filter((numero) => numero < pivote).length;

/** El que tiene por delante, en orden, esa cantidad de números. */
export const conTantosMenores = (numeros: readonly number[], cuantos: number): number =>
  deMenorAMayor(numeros)[cuantos] ?? Math.max(...numeros);

/** Los demás en el orden que se pida, y el pivote donde lo espera cada una: Lomuto, al final; Hoare, en medio. */
export function preparar(
  numeros: readonly number[],
  orden: Orden,
  pivote: number,
  manera: Manera,
): readonly number[] {
  const otros = numeros.filter((numero) => numero !== pivote);
  const enOrden = deMenorAMayor(otros);
  const puestos = orden === 'como-viene' ? otros : orden === 'en-orden' ? enOrden : enOrden.toReversed();
  const casilla = manera === 'hoare' ? Math.floor((numeros.length - 1) / 2) : otros.length;
  return puestos.toSpliced(casilla, 0, pivote);
}

export function cambiar(numeros: readonly number[], una: number, otra: number): readonly number[] {
  const [este, aquel] = [numeros[una], numeros[otra]];
  if (este === undefined || aquel === undefined) return numeros;
  return numeros.with(una, aquel).with(otra, este);
}
