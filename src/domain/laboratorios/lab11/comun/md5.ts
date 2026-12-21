/**
 * MD5 (RFC 1321), el resumen con el que libmemcached, ketama y Dynamo colocan servidores y claves en
 * un círculo. Hace años que se fabrican dos textos con el mismo MD5, así que no protege nada. Aquí solo
 * reparte: textos parecidos caen en sitios que no se parecen.
 */

/** Cuánto gira cada una de las cuatro operaciones de cada ronda. */
const GIROS: readonly (readonly [number, number, number, number])[] = [
  [7, 12, 17, 22],
  [5, 9, 14, 20],
  [4, 11, 16, 23],
  [6, 10, 15, 21],
];

/** La parte entera de 2³² · |sen(i + 1)|, tal como la da la tabla T del RFC. */
const TABLA: readonly number[] = [
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501, 0x698098d8,
  0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821, 0xf61e2562, 0xc040b340,
  0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8, 0x21e1cde6, 0xc33707d6, 0xf4d50d87,
  0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a, 0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c,
  0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70, 0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039,
  0xe6db99e5, 0x1fa27cf8, 0xc4ac5665, 0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92,
  0xffeff47d, 0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb,
  0xeb86d391,
];

const BYTES_POR_BLOQUE = 64;
/** Los ocho últimos bytes del último bloque dicen cuántos bits tenía el texto. */
const BYTES_DE_LONGITUD = 8;
const DOS_A_LA_32 = 2 ** 32;

/** Los bytes de un texto en UTF-8. Medio par sustituto se escribe como U+FFFD, igual que hace `TextEncoder`. */
function bytesUtf8(texto: string): number[] {
  const bytes: number[] = [];
  for (const caracter of texto.toWellFormed()) {
    const punto = caracter.codePointAt(0) ?? 0;
    if (punto < 0x80) bytes.push(punto);
    else if (punto < 0x800) bytes.push(0xc0 | (punto >> 6), 0x80 | (punto & 0x3f));
    else if (punto < 0x10000) {
      bytes.push(0xe0 | (punto >> 12), 0x80 | ((punto >> 6) & 0x3f), 0x80 | (punto & 0x3f));
    } else {
      bytes.push(
        0xf0 | (punto >> 18),
        0x80 | ((punto >> 12) & 0x3f),
        0x80 | ((punto >> 6) & 0x3f),
        0x80 | (punto & 0x3f),
      );
    }
  }
  return bytes;
}

/** El texto en palabras de 32 bits, con el uno, los ceros y la longitud que pide el RFC. */
function palabrasDe(texto: string): number[] {
  const bytes = bytesUtf8(texto);
  const bloques = Math.floor((bytes.length + BYTES_DE_LONGITUD) / BYTES_POR_BLOQUE) + 1;
  const palabras = Array.from({ length: bloques * 16 }, () => 0);
  const poner = (posicion: number, byte: number): void => {
    const palabra = posicion >> 2;
    palabras[palabra] = (palabras[palabra] ?? 0) | (byte << ((posicion % 4) * 8));
  };
  bytes.forEach((byte, posicion) => {
    poner(posicion, byte);
  });
  poner(bytes.length, 0x80);
  const bits = bytes.length * 8;
  palabras[palabras.length - 2] = (bits % DOS_A_LA_32) | 0;
  palabras[palabras.length - 1] = Math.floor(bits / DOS_A_LA_32);
  return palabras;
}

type Resumen = readonly [number, number, number, number];

/** La función que mezcla b, c y d: una por ronda, F, G, H e I en el RFC. */
function mezclar(ronda: number, b: number, c: number, d: number): number {
  if (ronda === 0) return (b & c) | (~b & d);
  if (ronda === 1) return (d & b) | (~d & c);
  if (ronda === 2) return b ^ c ^ d;
  return c ^ (b | ~d);
}

/** De dónde sale la palabra de cada operación: en la ronda r, `salto · i + desde`, dando la vuelta a las 16. */
const LECTURA: readonly (readonly [salto: number, desde: number])[] = [
  [1, 0],
  [5, 1],
  [3, 5],
  [7, 0],
];

/** Cada operación con todo resuelto: qué constante suma, qué palabra lee y cuánto gira. */
const OPERACIONES = TABLA.map((constante, orden) => {
  const ronda = orden >> 4;
  const [salto, desde] = LECTURA[ronda] ?? [0, 0];
  const giro = GIROS[ronda]?.[orden % 4] ?? 0;
  return { ronda, constante: constante | 0, palabra: (salto * orden + desde) % 16, giro };
});

/** Las cuatro palabras de 32 bits, sin signo, del resumen de `texto`. */
export function md5(texto: string): Resumen {
  const palabras = palabrasDe(texto);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89 | 0;
  let c0 = 0x98badcfe | 0;
  let d0 = 0x10325476;
  for (let bloque = 0; bloque < palabras.length; bloque += 16) {
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (const { ronda, constante, palabra, giro } of OPERACIONES) {
      const suma = (a + mezclar(ronda, b, c, d) + constante + (palabras[bloque + palabra] ?? 0)) | 0;
      a = d;
      d = c;
      c = b;
      b = (b + ((suma << giro) | (suma >>> (32 - giro)))) | 0;
    }
    a0 = (a0 + a) | 0;
    b0 = (b0 + b) | 0;
    c0 = (c0 + c) | 0;
    d0 = (d0 + d) | 0;
  }
  return [a0 >>> 0, b0 >>> 0, c0 >>> 0, d0 >>> 0];
}

/** El resumen como se suele escribir: 32 cifras hexadecimales, con el byte menos significativo delante. */
export function md5EnHexadecimal(texto: string): string {
  return md5(texto)
    .flatMap((palabra) => [0, 8, 16, 24].map((bits) => (palabra >>> bits) & 0xff))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
