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
  ŀ: 'l',
  ς: 'σ',
  '–': '-',
  '—': '-',
  '‐': '-',
  '‑': '-',
  '’': "'",
  '‘': "'",
  '“': '"',
  '”': '"',
};
const QUE_SUSTITUIR = new RegExp(`[${Object.keys(EQUIVALENCIAS).join('')}]`, 'gu');

/** Minúsculas, sin tildes ni marcas y con un solo espacio entre palabras. */
export function plegar(texto: string): string {
  return texto
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(QUE_SUSTITUIR, (caracter) => EQUIVALENCIAS[caracter] ?? caracter)
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Las palabras de lo que escribe el lector, plegadas. */
export function palabrasDe(busqueda: string): readonly string[] {
  const plegada = plegar(busqueda);
  return plegada === '' ? [] : plegada.split(' ');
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
