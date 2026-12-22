/** Cómo se escriben los números en las narraciones y las piezas de este laboratorio. */

/** Un número a la española: `1.234,57`, con el signo menos de verdad y sin «menos cero». */
export function cifra(numero: number, decimales = 0): string {
  const [entera = '', fraccion] = Math.abs(numero).toFixed(decimales).split('.');
  const conPuntos = entera.replace(/\B(?=(?:\d{3})+$)/gu, '.');
  const texto = fraccion === undefined ? conPuntos : `${conPuntos},${fraccion}`;
  return numero < 0 && /[1-9]/u.test(texto) ? `−${texto}` : texto;
}

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${cifra(cuantos)} ${cuantos === 1 ? uno : varios}`;

const KIB = 1024;

/** Un tamaño en bytes, KiB o MiB, con un decimal si no es exacto. */
export function tamano(bytes: number): string {
  if (bytes < KIB) return contar(bytes, 'byte', 'bytes');
  const [valor, unidad] = bytes < KIB * KIB ? [bytes / KIB, 'KiB'] : [bytes / KIB / KIB, 'MiB'];
  const redondo = Math.round(valor * 10) / 10;
  return `${cifra(redondo, Number.isInteger(redondo) ? 0 : 1)} ${unidad}`;
}

/** «a, b y c», con «e» delante de una i. */
export function enumerar(cosas: readonly string[]): string {
  const ultima = cosas.at(-1);
  if (ultima === undefined) return '';
  const resto = cosas.slice(0, -1);
  if (resto.length === 0) return ultima;
  return `${resto.join(', ')} ${/^(?:y$|i|hi[^e])/iu.test(ultima) ? 'e' : 'y'} ${ultima}`;
}

export const hexadecimal = (direccion: number): string => `0x${direccion.toString(16)}`;
