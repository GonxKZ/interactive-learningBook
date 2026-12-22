/**
 * Un número y su unidad se leen juntos, así que la línea no puede acabar entre los dos: «20 %» o «64 KiB»
 * llevan en medio un espacio que no se parte. Al escribir se pone el espacio de siempre, y aquí se cambia.
 */

const ESPACIO_QUE_NO_SE_PARTE = '\u00A0';

/** Los símbolos que el libro pone detrás de un número. Los nombres, como «bytes» o «ciclos», sí se parten. */
const SIMBOLOS = [
  '[%‰]',
  '°C',
  '(?:[KMGTPE]i?|k)?B',
  '[kMG]bit',
  '[MG]T',
  '[kMGT]?Hz',
  '[fpnµm]?s',
  'min',
  'h',
  '[nµmck]?m[²³]?',
  '[mk]?g',
  '[nµmk]?[VAWJ]',
  '[fpnµ]F',
  '[kM]?Ω',
].join('|');

const HUECO = new RegExp(`(?<=[\\d⁰¹²³⁴-⁹])[ \\n](?=(?:${SIMBOLOS})(?![\\p{L}\\p{N}]))`, 'gu');

/** El mismo texto, con cada número pegado a su unidad. */
export function sinPartirCifras(texto: string): string {
  return texto.replace(HUECO, ESPACIO_QUE_NO_SE_PARTE);
}
