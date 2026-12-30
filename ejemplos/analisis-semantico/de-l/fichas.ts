// El analizador léxico del capítulo anterior, con las mismas siete reglas
// en una sola expresión regular.
export type Sitio = { linea: number; columna: number };
export type Ficha = { clase: Clase; texto: string; sitio: Sitio };
type Clase =
  'palabra' | 'real' | 'entero' | 'texto' | 'nombre' | 'simbolo' | 'fin';

const PALABRAS =
  'sea|var|fn|regla|estructura|si|sino|para|en|devuelve|cierto|falso|con|no';
const REGLAS: [Clase | 'hueco', string][] = [
  ['hueco', String.raw`\s+|#.*`],
  ['palabra', String.raw`(?:${PALABRAS})(?![\p{L}\p{M}\d_])`],
  ['real', String.raw`\d[\d_]*\.\d[\d_]*(?:[eE][+\-]?\d+)?`],
  ['entero', String.raw`\d[\d_]*`],
  ['texto', String.raw`"(?:[^"\\\n]|\\.)*"`],
  ['nombre', String.raw`[\p{L}_][\p{L}\p{M}\d_]*`],
  [
    'simbolo',
    String.raw`->|\.\.|==|!=|<=|>=|\+\+|[\-+*\/%<>=\(\)\{\},:;.]`,
  ],
];
const FORMAS = new RegExp(
  REGLAS.map(([, forma]) => `(${forma})`).join('|'),
  'uy',
);

export function fichasDe(programa: string): Ficha[] {
  const texto = programa.normalize('NFC');
  const fichas: Ficha[] = [];
  let [i, linea, columna] = [0, 1, 1];
  while (i < texto.length) {
    FORMAS.lastIndex = i;
    const encaja = FORMAS.exec(texto);
    if (encaja === null) throw new Error(`¿qué es esto? línea ${linea}`);
    const [trozo] = encaja;
    const cual = encaja.findIndex((g, n) => n > 0 && g !== undefined) - 1;
    const clase = REGLAS[cual]?.[0] ?? 'hueco';
    if (clase !== 'hueco')
      fichas.push({ clase, texto: trozo, sitio: { linea, columna } });
    for (const letra of trozo)
      if (letra === '\n') [linea, columna] = [linea + 1, 1];
      else columna += 1;
    i += trozo.length;
  }
  fichas.push({ clase: 'fin', texto: '', sitio: { linea, columna } });
  return fichas;
}
