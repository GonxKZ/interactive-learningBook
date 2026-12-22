/**
 * Fracciones exactas con enteros grandes. Cualquier número de coma flotante es una, y también lo es el
 * resultado sin redondear de sumar, restar, multiplicar o dividir dos. Con ellas se sabe cuánto se ha
 * perdido en cada cuenta sin calcularlo, a su vez, en coma flotante.
 */
import { decimal } from './bits.ts';

export interface Racional {
  readonly num: bigint;
  /** Siempre positivo, y sin factores comunes con `num`. */
  readonly den: bigint;
}

const absoluto = (valor: bigint): bigint => (valor < 0n ? -valor : valor);

function divisorComun(a: bigint, b: bigint): bigint {
  let [x, y] = [absoluto(a), absoluto(b)];
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

export function racional(num: bigint, den = 1n): Racional {
  const comun = divisorComun(num, den) * (den < 0n ? -1n : 1n);
  return { num: num / comun, den: den / comun };
}

export const CERO: Racional = { num: 0n, den: 1n };

/** `entero` × 2^`exponente`. */
export function porPotenciaDeDos(entero: bigint, exponente: number): Racional {
  return exponente >= 0 ? racional(entero << BigInt(exponente)) : racional(entero, 1n << BigInt(-exponente));
}

export const opuesto = ({ num, den }: Racional): Racional => ({ num: -num, den });

export const valorAbsoluto = ({ num, den }: Racional): Racional => ({ num: absoluto(num), den });

export const sumarRacionales = (a: Racional, b: Racional): Racional =>
  racional(a.num * b.den + b.num * a.den, a.den * b.den);

export const restarRacionales = (a: Racional, b: Racional): Racional => sumarRacionales(a, opuesto(b));

export const multiplicarRacionales = (a: Racional, b: Racional): Racional =>
  racional(a.num * b.num, a.den * b.den);

/** `null` si se divide entre cero. */
export const dividirRacionales = (a: Racional, b: Racional): Racional | null =>
  b.num === 0n ? null : racional(a.num * b.den, a.den * b.num);

export function compararRacionales(a: Racional, b: Racional): -1 | 0 | 1 {
  const diferencia = a.num * b.den - b.num * a.den;
  return diferencia < 0n ? -1 : diferencia > 0n ? 1 : 0;
}

/** «−16 777 216,5»: todas las cifras, o `null` si no se acaban nunca, como en 1/3. */
export function decimalCompleto({ num, den }: Racional): string | null {
  let resto = den;
  let [doses, cincos] = [0, 0];
  for (; resto % 2n === 0n; resto /= 2n) doses += 1;
  for (; resto % 5n === 0n; resto /= 5n) cincos += 1;
  if (resto !== 1n) return null;
  const cifras = Math.max(doses, cincos);
  const escalado = (absoluto(num) * 10n ** BigInt(cifras)) / den;
  const entera = escalado / 10n ** BigInt(cifras);
  const signo = num < 0n ? '−' : '';
  if (cifras === 0) return `${signo}${decimal(entera)}`;
  const fraccion = (escalado % 10n ** BigInt(cifras)).toString().padStart(cifras, '0');
  return `${signo}${decimal(entera)},${fraccion}`;
}

const SUPERINDICES = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'] as const;

/** «10⁻¹⁷». */
export function potenciaDeDiez(exponente: number): string {
  const cifras = String(Math.abs(exponente)).replace(/\d/gu, (cifra) => SUPERINDICES[Number(cifra)] ?? '');
  return `10${exponente < 0 ? '⁻' : ''}${cifras}`;
}

export interface CifrasSignificativas {
  /** Las cifras, sin ceros al final, como un entero. */
  readonly cifras: bigint;
  /** Potencia de diez de la primera cifra. */
  readonly exponente: number;
}

/** El número positivo `valor` con `cuantas` cifras, la última redondeada; en un empate, a la cifra par. */
export function cifrasSignificativas({ num, den }: Racional, cuantas: number): CifrasSignificativas {
  // El número de cifras del cociente da el exponente, o uno de más.
  let exponente = num.toString().length - den.toString().length;
  const alcanza = (e: number): boolean =>
    e >= 0 ? num >= den * 10n ** BigInt(e) : num * 10n ** BigInt(-e) >= den;
  if (!alcanza(exponente)) exponente -= 1;
  const escala = cuantas - 1 - exponente;
  const [n, d] = escala >= 0 ? [num * 10n ** BigInt(escala), den] : [num, den * 10n ** BigInt(-escala)];
  let cifras = n / d;
  const doble = 2n * (n % d);
  if (doble > d || (doble === d && cifras % 2n === 1n)) cifras += 1n;
  if (cifras === 10n ** BigInt(cuantas)) exponente += 1;
  while (cifras % 10n === 0n) cifras /= 10n;
  return { cifras, exponente };
}

/**
 * Un número que quepa en una frase: entero si es corto; si no, con `cuantas` cifras y sin potencia de diez
 * mientras se lea bien («0,33333»); y en notación científica el muy grande o el muy pequeño.
 */
export function enPocasCifras(valor: Racional, cuantas: number): string {
  if (valor.num === 0n) return '0';
  const { cifras, exponente } = cifrasSignificativas(valorAbsoluto(valor), cuantas);
  if (exponente < -5) return cientifica(valor, cuantas);
  const completo = decimalCompleto(valor);
  if (completo !== null && completo.length <= 4 * cuantas + 4) return completo;
  if (exponente >= cuantas) return cientifica(valor, cuantas);
  const detras = cifras.toString().length - 1 - exponente;
  const cortado = { num: valor.num < 0n ? -cifras : cifras, den: 10n ** BigInt(Math.max(detras, 0)) };
  return decimalCompleto(cortado) ?? cientifica(valor, cuantas);
}

/** «4,44 × 10⁻¹⁷», «10⁴», «0»: con `cuantas` cifras como mucho. */
export function cientifica(valor: Racional, cuantas: number): string {
  if (valor.num === 0n) return '0';
  const { cifras, exponente } = cifrasSignificativas(valorAbsoluto(valor), cuantas);
  const texto = cifras.toString();
  const numero = texto.length === 1 ? texto : `${texto.slice(0, 1)},${texto.slice(1)}`;
  const signo = valor.num < 0n ? '−' : '';
  if (exponente === 0) return `${signo}${numero}`;
  return numero === '1'
    ? `${signo}${potenciaDeDiez(exponente)}`
    : `${signo}${numero} × ${potenciaDeDiez(exponente)}`;
}
