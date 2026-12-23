/**
 * Cómo se comparan las palabras al buscar.
 *
 * Quien busca escribe deprisa, sin tildes y a veces en inglés: «linea de cache» tiene que encontrar
 * «línea de caché», y «TLBs», «TLB». Todo lo que se compara pasa antes por aquí, tanto lo que hay en el
 * libro como lo que escribe el lector, para que los dos lados se parezcan de la misma manera.
 */

/**
 * Sin mayúsculas, sin tildes ni diéresis; la eñe cuenta como ene y las ligaduras se separan.
 *
 * Va a minúsculas, a mayúsculas y otra vez a minúsculas porque hay letras que solo así acaban siendo la misma
 * se escriban como se escriban: «Weiß», «WEIẞ» y «WEISS» dan «weiss», y la «ı» turca, «i». La sigma griega
 * tiene dos minúsculas, y la del final de palabra cuenta como la otra.
 */
export function plegar(texto: string): string {
  return texto
    .normalize('NFKD')
    .toLowerCase()
    .toUpperCase()
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('ς', 'σ');
}

export interface Palabra {
  /** Plegada, tal como se compara: «swisstable», «cpp20». */
  readonly forma: string;
  /**
   * Si estaba escrita junta con mayúsculas por dentro, sus trozos: «swiss» y «table». Si no, nada. Cada uno se lee
   * como si estuviera suelto, así que puede no estar dentro de `forma`: «ColourSpace» da «color» y «space».
   */
  readonly partes: readonly string[];
  /** Dónde empieza y dónde acaba en el texto original, para poder resaltarla. */
  readonly inicio: number;
  readonly fin: number;
}

/**
 * Letras y cifras seguidas, con dos excepciones que cambian el sentido: el apóstrofo dentro de una
 * palabra («O’Hearn») y los nombres de lenguaje con signos («C++20», «C#»).
 */
const PALABRA = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*(?:\+\+\p{N}*|#(?![\p{L}\p{N}]))?/gu;

/** «Belady's» y «BELADY'S» se buscan como «Belady»; «C++», como «cpp»; «C#», como «csharp». */
function sinSignos(escrita: string): string {
  return escrita
    .replace(/['’]s$/iu, '')
    .replace(/['’]/gu, '')
    .replace('++', 'pp')
    .replace(/#$/u, 'sharp');
}

/**
 * El inglés británico escribe distinto algunas terminaciones, y las dos formas aparecen en las obras del
 * libro: «behaviour» y «behavior», «graph colouring» y «graph coloring». Se comparan como las americanas.
 * Las reglas piden delante una raíz de tres letras o una conocida, para no tocar «four», «rise» ni «filling».
 */
const BRITANICAS: readonly (readonly [RegExp, string])[] = [
  [/(?<=\p{L}{3})our(s|ed|ing|al|hood)?$/u, 'or$1'],
  [/(?<=\p{L}{3})is(e|es|ed|ing|er|ers|ation|ations)$/u, 'iz$1'],
  [/(?<=\p{L}{2})ys(e|es|ed|ing|er|ers)$/u, 'yz$1'],
  [/(model|label|signal|marshal|travel|cancel|tunnel|channel|level|fuel)l(ed|ing|er|ers)$/u, '$1$2'],
  [/(def|off|lic)ence/u, '$1ense'],
];

function aLaAmericana(forma: string): string {
  return BRITANICAS.reduce(
    (cambiada, [britanica, americana]) => cambiada.replace(britanica, americana),
    forma,
  );
}

/** «SwissTable» → «Swiss Table»; «XMLHttpRequest» → «XML Http Request». «TLBs» no se parte. */
function trozos(escrita: string): readonly string[] {
  return escrita
    .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll}{2,})/gu, '$1 $2')
    .split(' ');
}

export function palabrasDe(texto: string): readonly Palabra[] {
  return [...texto.matchAll(PALABRA)].map((encontrada) => {
    const escrita = sinSignos(encontrada[0]);
    const partes = trozos(escrita);
    return {
      forma: aLaAmericana(plegar(escrita)),
      partes: partes.length > 1 ? partes.map((parte) => aLaAmericana(plegar(parte))) : [],
      inicio: encontrada.index,
      fin: encontrada.index + encontrada[0].length,
    };
  });
}

const MENOS_LETRAS_DE_UNA_RAIZ = 3;

/**
 * Lo que queda de una palabra plegada al quitarle el plural y la vocal final: «líneas» y «línea» dan
 * «line»; «false» y «falso», «fals». El recorte es tosco a propósito: basta con que el singular y el
 * plural, o el masculino y el femenino, caigan en la misma raíz en los dos idiomas del libro.
 */
export function raizDe(forma: string): string {
  let raiz = forma;
  if (raiz.length > MENOS_LETRAS_DE_UNA_RAIZ && /[^s]s$/u.test(raiz)) raiz = raiz.slice(0, -1);
  if (raiz.length > MENOS_LETRAS_DE_UNA_RAIZ && /[aeo]$/u.test(raiz)) raiz = raiz.slice(0, -1);
  return raiz;
}

/** Palabras que aparecen en casi cualquier título y no ayudan a distinguir uno de otro. */
const VACIAS: ReadonlySet<string> = new Set([
  // Español
  'a',
  'al',
  'con',
  'de',
  'del',
  'e',
  'el',
  'en',
  'es',
  'la',
  'las',
  'lo',
  'los',
  'o',
  'para',
  'por',
  'que',
  'se',
  'su',
  'sus',
  'u',
  'un',
  'una',
  'unas',
  'unos',
  'y',
  // Inglés
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'in',
  'into',
  'is',
  'it',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
]);

export function esPalabraVacia(forma: string): boolean {
  return VACIAS.has(forma);
}
