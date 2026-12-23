/**
 * Una máquina de coma flotante en base diez con unas pocas cifras, como la que usan los libros para hacer las
 * cuentas a mano. Redondea al más cercano y, en un empate, a la cifra par. No tiene límite de exponente.
 */
import {
  CERO,
  absoluto,
  dividir,
  exponenteDeDiez,
  multiplicar,
  negar,
  parteEntera,
  potenciaDeDiez,
  racional,
  restar,
  comparar,
} from './racional.ts';
import type { Racional } from './racional.ts';

/** La distancia entre dos números seguidos en la zona de `valor`, que no puede ser cero. */
export const ulpDecimal = (valor: Racional, cifras: number): Racional =>
  potenciaDeDiez(exponenteDeDiez(absoluto(valor)) + 1 - cifras);

/** El número de `cifras` cifras más cercano a `valor`. */
export function redondearDecimal(valor: Racional, cifras: number): Racional {
  if (valor.n === 0n) return CERO;
  if (valor.n < 0n) return negar(redondearDecimal(negar(valor), cifras));
  const paso = ulpDecimal(valor, cifras);
  const cuenta = dividir(valor, paso);
  const abajo = parteEntera(cuenta);
  const sobra = comparar(restar(cuenta, racional(abajo)), racional(1n, 2n));
  const sube = sobra > 0 || (sobra === 0 && abajo % 2n === 1n);
  return multiplicar(racional(sube ? abajo + 1n : abajo), paso);
}

/** Lo más que se puede equivocar un redondeo, comparado con el número: media ulp de una potencia de diez. */
export const maximoErrorRelativo = (cifras: number): Racional =>
  dividir(potenciaDeDiez(1 - cifras), racional(2n));

/**
 * γ_k = ku / (1 − ku): lo que puede cambiar un sumando después de pasar por `cuantas` sumas que se equivocan
 * en `u` como mucho. Es `null` si ku llega a 1, porque entonces no se puede asegurar nada.
 */
export function cotaDeSumas(cuantas: number, u: Racional): Racional | null {
  const ku = multiplicar(racional(BigInt(cuantas)), u);
  const uno = racional(1n);
  return comparar(ku, uno) < 0 ? dividir(ku, restar(uno, ku)) : null;
}
