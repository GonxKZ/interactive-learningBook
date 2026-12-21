/**
 * Números escritos por una persona. Se leen sin pasar por el `number` de JavaScript, que ya habría
 * redondeado antes de que el libro pudiera enseñar cómo se redondea.
 */

/** `cifras × 10^escala`, con su signo aparte porque existe el −0. */
export interface Decimal {
  readonly negativo: boolean;
  readonly cifras: bigint;
  readonly escala: number;
}

/**
 * Los millares van separados por puntos, como en el libro, o por espacios. Un solo punto es la coma de quien
 * programa: «1.024» es uno y pico, salvo que después haya una coma o más puntos.
 */
const DECIMAL =
  /^([+-]?)(\d{1,3}(?:\.\d{3}){2,}(?!\.)|\d{1,3}(?:\.\d{3})+(?=,)|\d{1,3}(?: \d{3})+|\d*)(?:[.,](\d*))?(?:e([+-]?\d+))?$/iu;
const ENTERO = /^([+-]?)(\d{1,3}(?:\.\d{3})+|\d[\d _]*|0x[\da-f][\da-f _]*|0b[01][01 _]*)$/iu;

const limpiar = (texto: string) => texto.trim().replace(/\s/gu, ' ').replace('−', '-');

/** Un número con coma o con punto, con exponente si hace falta: «0,1», «1.4e-45». `null` si no lo es. */
export function leerDecimal(texto: string): Decimal | null {
  const [, signo, enteras = '', decimales = '', exponente = '0'] = DECIMAL.exec(limpiar(texto)) ?? [];
  const cifras = enteras.replace(/[. ]/gu, '') + decimales;
  if (cifras === '') return null;
  return { negativo: signo === '-', cifras: BigInt(cifras), escala: Number(exponente) - decimales.length };
}

/** Un entero en decimal, en hexadecimal con `0x` o en binario con `0b`. `null` si no lo es. */
export function leerEntero(texto: string): bigint | null {
  const [, signo, cuerpo] = ENTERO.exec(limpiar(texto)) ?? [];
  if (cuerpo === undefined) return null;
  const valor = BigInt(cuerpo.replace(/[. _]/gu, ''));
  return signo === '-' ? -valor : valor;
}
