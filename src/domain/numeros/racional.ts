/**
 * Fracciones exactas, para comparar lo que calcula una máquina con lo que tendría que salir.
 *
 * Una simulación de coma flotante no puede hacer sus cuentas con los `number` de JavaScript: redondean
 * ellos también y taparían justo lo que se quiere enseñar. Todo número de coma flotante finito es un entero
 * partido por una potencia de dos, y todo decimal que escribe una persona, partido por una de diez.
 */
export interface Racional {
  readonly n: bigint;
  /** Siempre mayor que cero y sin factores en común con `n`. */
  readonly d: bigint;
}

function mcd(a: bigint, b: bigint): bigint {
  let mayor = a < 0n ? -a : a;
  let menor = b < 0n ? -b : b;
  while (menor !== 0n) [mayor, menor] = [menor, mayor % menor];
  return mayor;
}

export function racional(n: bigint, d = 1n): Racional {
  if (d === 0n) throw new Error('No se puede dividir entre cero');
  const comun = mcd(n, d) * (d < 0n ? -1n : 1n);
  return { n: n / comun, d: d / comun };
}

export const CERO = racional(0n);

export const sumar = (a: Racional, b: Racional): Racional => racional(a.n * b.d + b.n * a.d, a.d * b.d);
export const negar = ({ n, d }: Racional): Racional => ({ n: -n, d });
export const restar = (a: Racional, b: Racional): Racional => sumar(a, negar(b));
export const multiplicar = (a: Racional, b: Racional): Racional => racional(a.n * b.n, a.d * b.d);
export const dividir = (a: Racional, b: Racional): Racional => racional(a.n * b.d, a.d * b.n);
export const absoluto = (a: Racional): Racional => (a.n < 0n ? negar(a) : a);

/** −1 si `a` es menor, 0 si son iguales y 1 si es mayor. */
export function comparar(a: Racional, b: Racional): -1 | 0 | 1 {
  const izquierda = a.n * b.d;
  const derecha = b.n * a.d;
  if (izquierda === derecha) return 0;
  return izquierda < derecha ? -1 : 1;
}

/** El mayor entero que no pasa del número. */
export function parteEntera({ n, d }: Racional): bigint {
  const cociente = n / d;
  return n < 0n && n % d !== 0n ? cociente - 1n : cociente;
}

export const potenciaDeDos = (exponente: number): Racional =>
  exponente >= 0 ? racional(2n ** BigInt(exponente)) : racional(1n, 2n ** BigInt(-exponente));

/** El número como dato plano, para guardarlo en el estado de una simulación: «13/2». */
export const clave = ({ n, d }: Racional): string => `${String(n)}/${String(d)}`;

export function deClave(texto: string): Racional {
  const [, n, d] = /^(-?\d+)\/(\d+)$/u.exec(texto) ?? [];
  if (n === undefined || d === undefined) throw new Error(`«${texto}» no es la clave de un racional`);
  return racional(BigInt(n), BigInt(d));
}

/** Más largo o con un exponente mayor no lo escribe nadie a mano, y las cuentas se harían eternas. */
const LARGO_MAXIMO = 80;
const EXPONENTE_MAXIMO = 400;

const SEPARADOR_DE_MILLARES = /(?<=\d)[ \u00A0\u202F](?=\d{3}(?!\d))/gu;

/** Lo que ha escrito una persona («6,5», «1e-3», «3/8»), o `null` si no es un número. */
export function deTexto(escrito: string): Racional | null {
  if (escrito.length > LARGO_MAXIMO) return null;
  const texto = escrito.trim().replace(SEPARADOR_DE_MILLARES, '').replace('−', '-').replace(',', '.');
  const [, arriba, abajo] = /^([+-]?\d+)\/(\d+)$/u.exec(texto) ?? [];
  if (arriba !== undefined && abajo !== undefined) {
    return BigInt(abajo) === 0n ? null : racional(BigInt(arriba), BigInt(abajo));
  }
  const [encontrado, signo = '', entera = '', decimal = '', exponente = '0'] =
    /^([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d+))?$/iu.exec(texto) ?? [];
  if (encontrado === undefined || entera + decimal === '') return null;
  const lugar = Number(exponente) - decimal.length;
  if (Math.abs(lugar) > EXPONENTE_MAXIMO) return null;
  const cifras = BigInt(signo + entera + decimal);
  return lugar >= 0 ? racional(cifras * 10n ** BigInt(lugar)) : racional(cifras, 10n ** BigInt(-lugar));
}

const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Un entero como exponente de una potencia: «⁻¹⁰». */
export const enSuperindice = (entero: number): string =>
  String(entero)
    .replace('-', '⁻')
    .replace(/\d/gu, (cifra) => SUPERINDICES.charAt(Number(cifra)));

/** Con cuatro cifras juntas y con más, de tres en tres, como manda la ortografía. */
const conMillares = (entero: string): string =>
  entero.length < 5 ? entero : entero.replace(/(?<=\d)(?=(?:\d{3})+$)/gu, '\u202F');

/** De `resto`, menor que 1, sus primeros decimales y si había más. */
function decimales(resto: Racional, cuantos: number): { readonly texto: string; readonly sobra: boolean } {
  const { n, d } = multiplicar(resto, racional(10n ** BigInt(cuantos)));
  const sobra = n % d !== 0n;
  const texto = String(n / d).padStart(cuantos, '0');
  // Los ceros del final solo dicen algo si detrás hay más cifras.
  return { texto: sobra ? texto : texto.replace(/0+$/u, ''), sobra };
}

/** Desde esta magnitud y hasta esta otra se escribe entero; fuera de ahí, con una potencia de diez. */
const DESDE = racional(1n, 10n ** 6n);
const HASTA = racional(10n ** 15n);

/** El exponente de diez de la primera cifra de un número mayor que cero: 2 para 640 y −3 para 0,0064. */
export function exponenteDeDiez({ n, d }: Racional): number {
  let exponente = String(n).length - String(d).length;
  if (comparar({ n, d }, potenciaDeDiez(exponente)) < 0) exponente -= 1;
  return exponente;
}

export const potenciaDeDiez = (exponente: number): Racional =>
  exponente >= 0 ? racional(10n ** BigInt(exponente)) : racional(1n, 10n ** BigInt(-exponente));

/**
 * El número en decimal, con coma y con `cifras` cifras significativas como mucho. Si no caben todas se
 * cortan, sin redondear, y se dice con unos puntos suspensivos. La parte entera se escribe siempre completa.
 */
export function escribir(valor: Racional, cifras: number): string {
  if (valor.n < 0n) return `−${escribir(negar(valor), cifras)}`;
  if (valor.n === 0n) return '0';
  const orden = exponenteDeDiez(valor);
  if (comparar(valor, DESDE) < 0 || comparar(valor, HASTA) >= 0) {
    return `${escribir(dividir(valor, potenciaDeDiez(orden)), cifras)} · 10${enSuperindice(orden)}`;
  }
  const entera = parteEntera(valor);
  const { texto, sobra } = decimales(restar(valor, racional(entera)), Math.max(1, cifras - 1 - orden));
  const final = `${texto}${sobra ? '…' : ''}`;
  return `${conMillares(String(entera))}${final === '' ? '' : `,${final}`}`;
}
