/**
 * La regla de la ortografía del grafo (ADR 0003).
 *
 * El grafo original está escrito casi sin tildes. Las correcciones de `datos/ortografia/grafo.es.json`
 * solo pueden poner una marca sobre un carácter que no llevaba ninguna, y solo una de estas:
 *
 * - la tilde sobre una vocal: á, é, í, ó, ú y sus mayúsculas;
 * - la virgulilla de la eñe: ñ, Ñ;
 * - la diéresis sobre la u: ü, Ü;
 * - la diéresis sobre la o, pero solo en los dos apellidos que la llevan: Hölzle y Löf (Martin-Löf).
 *
 * Todo lo demás sigue igual, carácter a carácter, también las marcas que ya traía el original. La lista
 * es cerrada a propósito. «≮» es «<» seguido de la marca U+0338, así que una regla que admitiera
 * cualquier marca dejaría convertir «<2%» en «≮2%». Tampoco se admiten «¿» ni «¡»: en el grafo no hay
 * preguntas ni exclamaciones que los pidan.
 */

const LETRAS_DEL_ESPANOL = new Set(Array.from('áéíóúÁÉÍÓÚñÑüÜ'));
const O_CON_DIERESIS = 'ö';
const APELLIDOS_CON_O_CON_DIERESIS = new Set(['Hölzle', 'Löf']);

const MARCAS = /\p{M}/gu;
const LETRA = /\p{L}/u;
const ANTES_DE_CADA_CARACTER = /(?=\P{M})/u;
/** Caracteres que se muestran a cada lado del primer sitio en que falla una corrección. */
const MARGEN = 10;

export interface Diferencia {
  /** Qué hace la corrección que la regla no permite. */
  readonly motivo: string;
  /** Los dos textos alrededor del primer sitio en que falla, en NFC. */
  readonly original: string;
  readonly corregido: string;
}

/** El texto partido en caracteres, cada uno con sus marcas detrás y en NFD: «año» da a, n + U+0303, o. */
function caracteres(texto: string): readonly string[] {
  return texto.normalize('NFD').split(ANTES_DE_CADA_CARACTER);
}

function base(caracter: string): string {
  return caracter.replace(MARCAS, '');
}

/** La palabra de la que forma parte la letra `i`, en NFC. */
function palabraEn(caracteres: readonly string[], i: number): string {
  let desde = i;
  while (LETRA.test(caracteres[desde - 1] ?? '')) desde -= 1;
  let hasta = i;
  while (LETRA.test(caracteres[hasta] ?? '')) hasta += 1;
  return caracteres.slice(desde, hasta).join('').normalize('NFC');
}

/** Si la regla deja escribir el carácter `i` de la corrección donde el original no tenía marca. */
function seAdmite(caracter: string, corregido: readonly string[], i: number): boolean {
  const letra = caracter.normalize('NFC');
  if (LETRAS_DEL_ESPANOL.has(letra)) return true;
  return letra === O_CON_DIERESIS && APELLIDOS_CON_O_CON_DIERESIS.has(palabraEn(corregido, i));
}

function motivo(original: readonly string[], corregido: readonly string[], i: number): string | null {
  const era = original[i];
  const es = corregido[i];
  if (era === es) return null;
  if (era === undefined || es === undefined || base(era) !== base(es))
    return 'cambia, quita o añade un carácter';
  if (era !== base(era)) return 'quita o cambia una marca que ya traía el original';
  return seAdmite(es, corregido, i) ? null : 'pone una marca que la regla no admite';
}

function alrededor(caracteres: readonly string[], i: number): string {
  return caracteres
    .slice(Math.max(0, i - MARGEN), i + MARGEN)
    .join('')
    .normalize('NFC');
}

/** Qué falla en la corrección y dónde, o null si respeta el original. */
export function dondeDifieren(original: string, corregido: string): Diferencia | null {
  const antes = caracteres(original);
  const despues = caracteres(corregido);
  const motivos = Array.from({ length: Math.max(antes.length, despues.length) }, (_, i) =>
    motivo(antes, despues, i),
  );
  for (const [i, fallo] of motivos.entries()) {
    if (fallo !== null)
      return { motivo: fallo, original: alrededor(antes, i), corregido: alrededor(despues, i) };
  }
  return null;
}

/** Si `corregido` es `original` con tildes, eñes o diéresis puestas según la regla, y nada más. */
export function respetaElOriginal(original: string, corregido: string): boolean {
  return dondeDifieren(original, corregido) === null;
}

/**
 * El texto sin las marcas que la regla deja poner, en NFC. Un texto y cualquier corrección que lo
 * respete tienen el mismo esqueleto. La diéresis de la o se quita siempre, también fuera de los dos
 * apellidos; los signos de apertura y las demás marcas se quedan.
 */
export function esqueleto(texto: string): string {
  return caracteres(texto)
    .map((caracter) => {
      const letra = caracter.normalize('NFC');
      return LETRAS_DEL_ESPANOL.has(letra) || letra === O_CON_DIERESIS ? base(caracter) : caracter;
    })
    .join('')
    .normalize('NFC');
}
