/** Palabras de 32 bits de las que puede conocerse solo una parte. */
import type { Palabra } from './estado.ts';

export const TODOS = 0xffffffff;

const sinSigno = (numero: number): number => numero >>> 0;

export const valorDelBit = (numero: number, bit: number): number => sinSigno(numero >>> bit) % 2;

export const BITS: readonly number[] = Array.from({ length: 32 }, (_, bit) => bit);

export const cuantosBits = (numero: number): number =>
  BITS.filter((bit) => valorDelBit(numero, bit) === 1).length;

/** Los bits que valen otra cosa, o que en una de las dos se conocen y en la otra no. */
export const bitsQueCambian = (una: Palabra, otra: Palabra): readonly number[] =>
  BITS.filter((bit) => leer(una, bit) !== leer(otra, bit));

/** El valor de la palabra o de uno de sus bits; `null` si no se conoce entero. */
export function leer({ valor, conocidos }: Palabra, bit: number | null): number | null {
  if (bit === null) return conocidos === TODOS ? valor : null;
  return valorDelBit(conocidos, bit) === 1 ? valorDelBit(valor, bit) : null;
}

/** Escribir en un alias cambia un bit, y de lo que se escribe solo cuenta el bit 0. */
export function escribir(palabra: Palabra, bit: number | null, valor: number): Palabra {
  if (bit === null) return { ...palabra, valor, conocidos: TODOS };
  const mascara = sinSigno(1 << bit);
  return {
    ...palabra,
    valor: sinSigno(valor % 2 === 1 ? palabra.valor | mascara : palabra.valor & ~mascara),
    conocidos: sinSigno(palabra.conocidos | mascara),
  };
}
