/**
 * Lo que no se separa al pasar de renglón: una cifra y su unidad, «página» y su número, y un trozo corto de
 * código con la puntuación que lleva pegada.
 */

const DURO = '\u00A0';

const UNIDADES = [
  // Tiempo y frecuencia
  ...['ps', 'ns', 'µs', 'μs', 'ms', 's', 'min', 'h', 'ciclos?', '[kMG]?Hz'],
  // Información, también por segundo
  ...['bits?', 'bytes?', '[KMGTPE]i?B', 'kB', '[kMGT]b', '[MGT]T'],
  // Lo demás que se mide en el libro
  ...['%', '‰', 'px', '[nµμmck]?m', '[mµμ]A', '[km]?V', '[mµμkM]?W', '[pnµμmk]?J', '[pnf]F', 'k?Ω', '°C?'],
].join('|');

/** Una cifra acaba en cifra: el punto de «el dibujo 2. A partir de ahí» es del final de la frase. */
const CIFRA = String.raw`(?<![\p{L}\p{N}_])[−-]?\d(?:[\d.,]*\d)?`;
const CON_UNIDAD = new RegExp(`(${CIFRA})\\s+(?=(?:${UNIDADES})(?:/[\\p{L}]+)?(?![\\p{L}\\p{N}_]))`, 'gu');

const LUGARES = [
  ...['p[áa]ginas?', 'p[áa]gs?\\.', 'cap[íi]tulos?', 'cap\\.', 'vol[úu]men(?:es)?', 'vol\\.', 'apartados?'],
  ...['secci(?:ón|ones)', 'l[íi]neas?', 'figuras?', 'fig\\.', 'tablas?', 'l[áa]minas?', 'p[áa]rr\\.', '§§?'],
].join('|');
const CON_NUMERO = new RegExp(`(?<![\\p{L}\\p{N}_])(${LUGARES})\\s+(?=\\d|[IVX]+(?![\\p{L}\\p{N}_]))`, 'giu');

/** Los millares van separados con un espacio: «65 536». */
const MILLARES = /(?<![\p{L}\p{N}_.,])(\d{1,3})\s(?=\d{3}(?:\s\d{3})*(?!\d))/gu;

/** El mismo texto, con un espacio que no se parte donde no debe partirse. */
export function unirCifras(texto: string): string {
  return texto
    .replace(MILLARES, `$1${DURO}`)
    .replace(CON_UNIDAD, `$1${DURO}`)
    .replace(CON_NUMERO, `$1${DURO}`);
}

/** Hasta aquí, un trozo de código dentro de una frase va entero en su renglón. Más largo, en un teléfono no cabe. */
const CODIGO_CORTO = 24;

export function vaEntero(codigo: string): boolean {
  return codigo.length > 0 && codigo.length <= CODIGO_CORTO;
}

export interface Bordes {
  /** La puntuación que cierra lo que hay antes: la coma, el paréntesis. */
  readonly cierre: string;
  readonly cuerpo: string;
  /** La que abre lo que viene después. */
  readonly apertura: string;
}

/** Qué parte de un texto va pegada al código que tiene a cada lado. */
export function bordesDe(texto: string): Bordes {
  const cierre = /^[)\]»”’.,;:!?…]+/u.exec(texto)?.[0] ?? '';
  const resto = texto.slice(cierre.length);
  const apertura = /[([«“‘¿¡]+$/u.exec(resto)?.[0] ?? '';
  return { cierre, cuerpo: resto.slice(0, resto.length - apertura.length), apertura };
}
