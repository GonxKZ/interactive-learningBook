/** Números 16.16: un entero de 32 bits en el que los 16 de abajo son la fracción. Las cuentas son de enteros, y exactas. */
import { comparar, multiplicar, negar, racional } from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';

/** Los bits de la fracción. */
export const FRACCION = 16;
export const ESCALA = 65_536n;
/** Las cifras de cuatro bits que tiene un número de 32. */
export const CIFRAS = 8;

const TOPE = racional(32_768n);

/** Si se puede guardar. El menor es −32 768 y el mayor se queda a un paso de 32 768. */
export const cabe = (valor: Racional): boolean =>
  comparar(valor, TOPE) < 0 && comparar(valor, negar(TOPE)) >= 0;

/** Se quita lo que no llega a un paso, como hace `(int32_t)(x * 65536)`. */
export function guardar(valor: Racional): bigint {
  const { n, d } = multiplicar(valor, racional(ESCALA));
  return n / d;
}

export const leer = (guardado: bigint): Racional => racional(guardado, ESCALA);

/** Los cuatro bits que hay en un lugar, contando desde la derecha y con el signo en complemento a dos. */
export const cifraEn = (numero: bigint, lugar: number): number => Number((numero >> BigInt(4 * lugar)) & 15n);

export const enBits = (cifra: number): string => cifra.toString(2).padStart(4, '0');

/** Lo que queda al guardar un entero en tantos bits: los de abajo, leídos con signo. */
export const enTantosBits = (ancho: number, numero: bigint): bigint => BigInt.asIntN(ancho, numero);
