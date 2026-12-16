/**
 * Buscar como busca una persona: «napierala» encuentra a Napierała, «stenstrom» a Stenström y
 * «1979-1991» el título que lleva una raya entre los dos años.
 */

/**
 * Letras que la descomposición de Unicode no separa de su marca y que nadie teclea en una búsqueda, y
 * signos tipográficos que tienen una versión en cualquier teclado.
 */
const EQUIVALENCIAS: Readonly<Record<string, string>> = {
  ł: 'l',
  đ: 'd',
  ø: 'o',
  æ: 'ae',
  œ: 'oe',
  ß: 'ss',
  ı: 'i',
  þ: 'th',
  ð: 'd',
  ħ: 'h',
  // La ele geminada (ŀ) se descompone en ele y punto volado: sin el punto, «col·lecció» es «colleccio».
  '·': '',
  ς: 'σ',
  '–': '-',
  '—': '-',
  '‐': '-',
  '‑': '-',
  '‒': '-',
  '―': '-',
  '−': '-',
  '’': "'",
  '‘': "'",
  '‚': "'",
  '‹': "'",
  '›': "'",
  '“': '"',
  '”': '"',
  '„': '"',
  '«': '"',
  '»': '"',
};
const QUE_SUSTITUIR = new RegExp(`[${Object.keys(EQUIVALENCIAS).join('')}]`, 'gu');

/**
 * Minúsculas, sin tildes ni marcas y con un solo espacio entre palabras. Se quitan también los
 * caracteres invisibles (el guion de corte, el espacio de anchura cero) que trae un texto copiado de un
 * PDF o de una web: «lam\u00ADport» es «lamport».
 */
export function plegar(texto: string): string {
  return texto
    .normalize('NFKD')
    .replace(/[\p{M}\p{Cf}]/gu, '')
    .toLowerCase()
    .replace(QUE_SUSTITUIR, (caracter) => EQUIVALENCIAS[caracter] ?? caracter)
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Comillas pegadas al principio o al final de una palabra, ya plegadas. */
const COMILLAS_EN_LOS_BORDES = /^["']+|["']+$/gu;

/**
 * Las palabras de lo que escribe el lector, plegadas y sin repetir. Las comillas que las rodean no
 * cuentan: quien escribe "time clocks" o «Time», por costumbre, busca esas palabras y no las comillas.
 * Una palabra repetida no restringe nada más y cuesta lo mismo: cien veces «a» es una sola.
 */
export function palabrasDe(busqueda: string): readonly string[] {
  const palabras = plegar(busqueda)
    .split(' ')
    .map((palabra) => palabra.replace(COMILLAS_EN_LOS_BORDES, ''))
    .filter((palabra) => palabra !== '');
  return [...new Set(palabras)];
}

/**
 * El texto en el que se busca una obra, plegado una sola vez al preparar el índice. Cada campo (el
 * título, cada autor, cada año) va en su línea, y como una palabra buscada nunca lleva un salto de
 * línea, no puede empezar en un campo y terminar en el siguiente.
 */
export function textoDeBusqueda(campos: readonly string[]): string {
  return campos.map(plegar).join('\n');
}

/**
 * Si todas las palabras aparecen en el texto, aunque sea como parte de otra: quien escribe «clock»
 * mientras teclea «clocks» ya ve lo que busca.
 */
export function coincide(palabras: readonly string[], textoPlegado: string): boolean {
  return palabras.every((palabra) => textoPlegado.includes(palabra));
}
