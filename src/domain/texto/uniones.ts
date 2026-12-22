/**
 * Lo que no se separa al pasar de renglón: una cifra y su unidad, «página» y su número, un producto como
 * «1000 × 1000», un nombre con guion como «Cortex-M4», y un trozo corto de código con la puntuación que lleva
 * pegada.
 */

const DURO = '\u00A0';

const UNIDADES = [
  // Tiempo y frecuencia
  ...['fs', 'ps', 'ns', 'µs', 'μs', 'ms', 's', 'min', 'h', 'ciclos?', '[kMG]?Hz'],
  // Información, también por segundo
  ...['bits?', 'bytes?', '[KMGTPE]i?B', 'kB', '[kMGT]b(?:it)?', '[MGT]T'],
  // Lo demás que se mide en el libro
  ...[
    '%',
    '‰',
    'px',
    '[nµμmck]?m[²³]?',
    '[mk]?g',
    '[mµμ]A',
    '[km]?V',
    '[mµμkM]?W',
    '[pnµμmk]?J',
    '[pnf]F',
    'k?Ω',
    '°C?',
  ],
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

/** «1000 × 1000», «n × m». Entre palabras largas, el signo sí puede quedar a final de renglón. */
const PRODUCTO = /(?<!\p{L})([\d.,]*\d|\p{L})\s+×\s+(?=\d|\p{L}(?!\p{L}))/gu;

/** El mismo texto, con un espacio que no se parte donde no debe partirse. */
export function unirCifras(texto: string): string {
  return texto
    .replace(MILLARES, `$1${DURO}`)
    .replace(CON_UNIDAD, `$1${DURO}`)
    .replace(CON_NUMERO, `$1${DURO}`)
    .replace(PRODUCTO, `$1${DURO}×${DURO}`);
}

export interface Trozo {
  readonly texto: string;
  /** No se parte en dos renglones. */
  readonly junto: boolean;
}

function trocear(texto: string, donde: string, que: RegExp): readonly Trozo[] {
  const salen: Trozo[] = [];
  let hasta = 0;
  for (const { 0: encontrado, index } of donde.matchAll(que)) {
    if (index > hasta) salen.push({ texto: texto.slice(hasta, index), junto: false });
    hasta = index + encontrado.length;
    salen.push({ texto: texto.slice(index, hasta), junto: true });
  }
  if (hasta < texto.length) salen.push({ texto: texto.slice(hasta), junto: false });
  return salen;
}

const PARTE = String.raw`[\p{L}\p{N}]+`;
const SOLTERA = String.raw`(?<![\p{L}\p{N}_-])`;
/** Algo con una cifra, unas siglas o una letra sola: «M4», «RISC», «V». */
const DE_NOMBRE = String.raw`(?:\p{L}*\p{N}[\p{L}\p{N}]*|\p{Lu}{2,}\p{Ll}?|\p{L})(?![\p{L}\p{N}])`;
/** Un nombre con guion en el que alguna parte es así. Los compuestos de palabras corrientes sí se parten. */
const NOMBRE = `${SOLTERA}(?=(?:${PARTE}-)*${DE_NOMBRE})(?=[\\p{L}\\p{N}-]{3,24}(?![\\p{L}\\p{N}_-]))${PARTE}(?:-${PARTE})+`;
const NOMBRES = new RegExp(NOMBRE, 'gu');
/** Lo mismo, y también lo que `unirCifras` ha unido con un espacio duro. */
const NOMBRES_Y_CIFRAS = new RegExp(`[^\\s]+(?:${DURO}[^\\s]+)+|${NOMBRE}`, 'gu');

/** El texto en trozos, sin cambiarle nada: los nombres con guion y cifra o sigla, aparte y enteros. */
export function separarNombres(texto: string): readonly Trozo[] {
  return trocear(texto, texto, NOMBRES);
}

/** De un titular salen su dirección y su entrada en el índice: sus cifras se unen también sin tocar el texto. */
export function separarEnTitular(texto: string): readonly Trozo[] {
  const unido = unirCifras(texto);
  return trocear(texto, unido.length === texto.length ? unido : texto, NOMBRES_Y_CIFRAS);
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
