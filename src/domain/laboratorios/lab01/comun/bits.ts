/**
 * Patrones de bits y sus lecturas: lo que comparten las mesas del laboratorio 1.
 *
 * En la memoria solo hay bits. Un patrón de n bits se guarda aquí como un entero grande entre 0 y
 * 2ⁿ − 1, que es su lectura sin signo; cualquier otra lectura se calcula a partir de él. Los enteros
 * grandes de JavaScript (`bigint`) no pierden precisión con 64 bits, y el `number` sí la pierde.
 */

export type Signo = 'con-signo' | 'sin-signo';

/** n unos seguidos: el mayor patrón de n bits. */
export function mascara(anchura: number): bigint {
  return (1n << BigInt(anchura)) - 1n;
}

/** El patrón de n bits que guarda un valor: su posición en el círculo de 2ⁿ patrones. */
export function patronDe(valor: bigint, anchura: number): bigint {
  return BigInt.asUintN(anchura, valor);
}

/**
 * El patrón leído en complemento a dos: el bit más alto pesa −2ⁿ⁻¹ y los demás, lo mismo que sin signo
 * (C23, §6.2.6.2 ¶2).
 */
export function leerConSigno(patron: bigint, anchura: number): bigint {
  return BigInt.asIntN(anchura, patron);
}

export function leer(patron: bigint, anchura: number, signo: Signo): bigint {
  return signo === 'con-signo' ? leerConSigno(patron, anchura) : patronDe(patron, anchura);
}

export function bitDe(patron: bigint, posicion: number): 0 | 1 {
  return ((patron >> BigInt(posicion)) & 1n) === 1n ? 1 : 0;
}

export function minimo(anchura: number, signo: Signo): bigint {
  return signo === 'con-signo' ? -(1n << BigInt(anchura - 1)) : 0n;
}

export function maximo(anchura: number, signo: Signo): bigint {
  return signo === 'con-signo' ? (1n << BigInt(anchura - 1)) - 1n : mascara(anchura);
}

export function cabe(valor: bigint, anchura: number, signo: Signo): boolean {
  return valor >= minimo(anchura, signo) && valor <= maximo(anchura, signo);
}

/** «0111 1111»: de cuatro en cuatro, como se leen los bits en voz alta. */
export function binarioAgrupado(patron: bigint, anchura: number): string {
  const digitos = patronDe(patron, anchura).toString(2).padStart(anchura, '0');
  return digitos.replace(/(?<=.)(?=(?:.{4})+$)/gu, ' ');
}

/** «0x7F», «0xFFFF FFFB»: con todas sus cifras y, desde 32 bits, de cuatro en cuatro. */
export function hexadecimal(patron: bigint, anchura: number): string {
  const digitos = patronDe(patron, anchura)
    .toString(16)
    .toUpperCase()
    .padStart(anchura / 4, '0');
  return `0x${digitos.replace(/(?<=.)(?=(?:.{4})+$)/gu, ' ')}`;
}

/**
 * «65 536», «4096», «−5»: desde cinco cifras, de tres en tres con un espacio fino que no se parte, y el signo
 * menos tipográfico. Es como se escriben los números en el texto del libro.
 */
export function decimal(valor: bigint): string {
  const cifras = (valor < 0n ? -valor : valor).toString();
  const escrito = cifras.length < 5 ? cifras : cifras.replace(/(?<=\d)(?=(?:\d{3})+$)/gu, '\u202F');
  return valor < 0n ? `−${escrito}` : escrito;
}

const SUPERINDICES = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'] as const;

/** «2⁸», «2⁻¹²⁶»: una potencia de dos escrita como en el texto del libro. */
export function potenciaDeDos(exponente: number): string {
  const cifras = String(Math.abs(exponente)).replace(/\d/gu, (cifra) => SUPERINDICES[Number(cifra)] ?? '');
  return `2${exponente < 0 ? '⁻' : ''}${cifras}`;
}

const CON_MILLARES = /^\d{1,3}([. \u00A0\u202F])\d{3}(?:\1\d{3})*$/u;
const DECIMAL = /^\d+(?:_\d+)*$/u;
const HEXADECIMAL = /^0x[0-9a-f]+(?:[ _][0-9a-f]+)*$/iu;
const BINARIO = /^0b[01]+(?:[ _][01]+)*$/iu;

/**
 * Un entero escrito por el lector: en decimal (con los millares separados por espacios, puntos o guiones
 * bajos), en hexadecimal con `0x` o en binario con `0b`, con un signo delante si quiere. `null` si no es un
 * entero.
 */
export function leerLiteral(texto: string): bigint | null {
  const limpio = texto.trim();
  const negativo = limpio.startsWith('-') || limpio.startsWith('−');
  const cuerpo = negativo || limpio.startsWith('+') ? limpio.slice(1) : limpio;
  let valor: bigint;
  if (CON_MILLARES.test(cuerpo)) valor = BigInt(cuerpo.replace(/\D/gu, ''));
  else if (DECIMAL.test(cuerpo)) valor = BigInt(cuerpo.replaceAll('_', ''));
  else if (HEXADECIMAL.test(cuerpo) || BINARIO.test(cuerpo)) valor = BigInt(cuerpo.replace(/[ _]/gu, ''));
  else return null;
  return negativo ? -valor : valor;
}
