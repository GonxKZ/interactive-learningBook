/**
 * SHA-256 según FIPS 180-4, en TypeScript puro.
 *
 * El dominio no importa `node:crypto` ni depende del navegador, así que calcula la huella del
 * volcado canónico directamente sobre sus bytes. Las pruebas de propiedades comprueban que
 * coincide con `node:crypto` para cualquier secuencia de bytes.
 */

// Primeros 32 bits de la parte fraccionaria de las raíces cúbicas de los 64 primeros primos.
const CONSTANTES: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
  0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
  0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
  0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
  0xc67178f2,
];

const rotarDerecha = (valor: number, bits: number): number => (valor >>> bits) | (valor << (32 - bits));

/** Resumen SHA-256 en 64 cifras hexadecimales minúsculas. No modifica `bytes`. */
export function sha256(bytes: Uint8Array): string {
  const longitud = bytes.byteLength;
  const totalBloques = Math.floor((longitud + 9 + 63) / 64);
  const relleno = new Uint8Array(totalBloques * 64);
  relleno.set(bytes);
  relleno[longitud] = 0x80;

  const vista = new DataView(relleno.buffer);
  const bitsAltos = Math.floor(longitud / 0x2000_0000);
  const bitsBajos = (longitud << 3) >>> 0;
  vista.setUint32(relleno.byteLength - 8, bitsAltos, false);
  vista.setUint32(relleno.byteLength - 4, bitsBajos, false);

  // Primeros 32 bits de la parte fraccionaria de las raíces cuadradas de los 8 primeros primos.
  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const programa = new DataView(new ArrayBuffer(256));

  for (let inicio = 0; inicio < relleno.byteLength; inicio += 64) {
    for (let t = 0; t < 16; t += 1) {
      programa.setUint32(t * 4, vista.getUint32(inicio + t * 4, false), false);
    }
    for (let t = 16; t < 64; t += 1) {
      const w15 = programa.getUint32((t - 15) * 4, false);
      const w2 = programa.getUint32((t - 2) * 4, false);
      const s0 = rotarDerecha(w15, 7) ^ rotarDerecha(w15, 18) ^ (w15 >>> 3);
      const s1 = rotarDerecha(w2, 17) ^ rotarDerecha(w2, 19) ^ (w2 >>> 10);
      const w =
        (programa.getUint32((t - 16) * 4, false) + s0 + programa.getUint32((t - 7) * 4, false) + s1) >>> 0;
      programa.setUint32(t * 4, w, false);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (const [t, k] of CONSTANTES.entries()) {
      const S1 = rotarDerecha(e, 6) ^ rotarDerecha(e, 11) ^ rotarDerecha(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + k + programa.getUint32(t * 4, false)) >>> 0;
      const S0 = rotarDerecha(a, 2) ^ rotarDerecha(a, 13) ^ rotarDerecha(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((palabra) => (palabra >>> 0).toString(16).padStart(8, '0'))
    .join('');
}

/** Resumen SHA-256 de un texto ASCII (como el volcado canónico). */
export function sha256Ascii(texto: string): string {
  const bytes = new Uint8Array(texto.length);
  for (let i = 0; i < texto.length; i += 1) {
    bytes[i] = texto.charCodeAt(i) & 0xff;
  }
  return sha256(bytes);
}
