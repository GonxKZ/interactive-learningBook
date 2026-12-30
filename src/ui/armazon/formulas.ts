/**
 * Qué letras de KaTeX va a pedir una página, según las clases que KaTeX ha escrito en sus fórmulas.
 *
 * La hoja de KaTeX elige la letra por la clase de cada trozo (`.mathnormal`, `.mathbb`…). Precargar las
 * que se usan hace que lleguen con el texto, en lugar de cuando el navegador ya ha leído la hoja y ha
 * encontrado la fórmula. Las raras (caligráfica, fraktur…) se dejan para cuando se pidan.
 */
export type LetraDeKatex =
  | 'Main-Regular'
  | 'Math-Italic'
  | 'Main-Italic'
  | 'Main-Bold'
  | 'Math-BoldItalic'
  | 'AMS-Regular'
  | 'Size1-Regular'
  | 'Size2-Regular'
  | 'Size3-Regular'
  | 'Size4-Regular';

type Regla = (clases: ReadonlySet<string>) => boolean;

const alguna =
  (...nombres: readonly string[]): Regla =>
  (clases) =>
    nombres.some((nombre) => clases.has(nombre));

/** `size1` también es un cuerpo de letra (`\tiny`); solo junto a `delimsizing` es la letra de los delimitadores. */
const delimitador =
  (tamano: string): Regla =>
  (clases) =>
    clases.has('delimsizing') && clases.has(tamano);

/** Qué clases de un mismo elemento hacen que KaTeX use cada letra, según katex.css. */
const REGLAS: readonly (readonly [LetraDeKatex, Regla])[] = [
  ['Main-Regular', alguna('katex')],
  ['Math-Italic', alguna('mathnormal')],
  ['Main-Italic', alguna('mathit')],
  ['Main-Bold', alguna('mathbf', 'textbf')],
  ['Math-BoldItalic', alguna('boldsymbol')],
  ['AMS-Regular', alguna('amsrm', 'mathbb', 'textbb')],
  ['Size1-Regular', (clases) => delimitador('size1')(clases) || alguna('small-op', 'delim-size1')(clases)],
  ['Size2-Regular', (clases) => delimitador('size2')(clases) || alguna('large-op')(clases)],
  ['Size3-Regular', delimitador('size3')],
  ['Size4-Regular', (clases) => delimitador('size4')(clases) || alguna('delim-size4')(clases)],
];

export function letrasDeKatex(html: string): readonly LetraDeKatex[] {
  const elementos = [...html.matchAll(/class="([^"]*)"/gu)].map(
    ([, valor = '']) => new Set(valor.split(/\s+/u)),
  );
  if (!elementos.some((clases) => clases.has('katex'))) return [];
  return REGLAS.filter(([, regla]) => elementos.some(regla)).map(([letra]) => letra);
}
