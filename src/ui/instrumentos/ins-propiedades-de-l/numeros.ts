/** Dónde cae cada número en el mapa, cómo se abrevia y qué bits tiene. */

const MAYOR = 2n ** 63n - 1n;
const BITS = 63;
const EXPONENTES = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const abs = (n: bigint): bigint => (n < 0n ? -n : n);

/** De un punto del eje a otro. Van del menor de los `Ent`, en −1, al mayor, en 1. */
export function enElEje(texto: string): number {
  const n = Number(BigInt(texto));
  // Los bits que ocupa, y su raíz. Sin ella, el 0, el 1 y el −1 caerían en el mismo sitio.
  return Math.sign(n) * Math.sqrt(Math.log2(1 + Math.abs(n)) / BITS);
}

const POTENCIAS = Array.from({ length: BITS }, (_, exponente) => 2n ** BigInt(exponente));
/** Los números que se pueden elegir con el dedo, de menor a mayor: el cero, las potencias de dos y los dos extremos. */
export const A_MANO: readonly string[] = [
  ...[...POTENCIAS, 2n ** 63n].reverse().map((n) => -n),
  0n,
  ...POTENCIAS,
  MAYOR,
].map(String);

/** El que queda más cerca de un punto del eje. */
export function elMasCercano(lugar: number): string {
  const lejos = (texto: string): number => Math.abs(enElEje(texto) - lugar);
  return A_MANO.reduce((mejor, texto) => (lejos(texto) < lejos(mejor) ? texto : mejor));
}

/** El siguiente hacia un lado o hacia el otro. En los extremos no se mueve. */
export function vecino(texto: string, hacia: -1 | 1): string {
  const lugar = A_MANO.indexOf(elMasCercano(enElEje(texto)));
  return A_MANO[lugar + hacia] ?? texto;
}

const elevado = (exponente: number): string =>
  exponente === 0
    ? '1'
    : `2${Array.from(String(exponente), (cifra) => EXPONENTES[Number(cifra)] ?? '').join('')}`;

/** Con potencias de dos, si basta con dos: «−2⁶³», «2⁵³ + 1». Los pequeños, y los que no se acortan, en decimal. */
export function abreviar(texto: string): string {
  const n = BigInt(texto);
  const signo = n < 0n ? '−' : '';
  const unos = losUnos(texto);
  const [primero = 0, segundo] = unos;
  if (abs(n) < 1024n) return `${signo}${abs(n)}`;
  if (unos.length === 1) return `${signo}${elevado(primero)}`;
  if (unos.length === 2 && segundo !== undefined && n > 0n)
    return `${elevado(primero)} + ${elevado(segundo)}`;
  return n === MAYOR ? '2⁶³ − 1' : `${signo}${abs(n)}`;
}

/** Los bits que están a uno en su tamaño, del que más pesa al que menos. */
export function losUnos(texto: string): readonly number[] {
  const bits = abs(BigInt(texto)).toString(2);
  return Array.from(bits).flatMap((bit, lugar) => (bit === '1' ? [bits.length - 1 - lugar] : []));
}

/** El mismo número con un bit al revés. */
export function conOtroBit(texto: string, bit: number): string {
  const n = BigInt(texto);
  const cambiado = abs(n) ^ (1n << BigInt(bit));
  return String(n < 0n ? -cambiado : cambiado);
}
