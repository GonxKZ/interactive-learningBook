import { leer, type Expresion } from './expresion.ts';

// region: reglas
const LETRA = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ_';
const CIFRAS = '[0-9](_?[0-9])*';

/** Las fichas de L. Si dos reglas cubren lo mismo, gana la primera. */
export const REGLAS: [clase: string, expresion: string][] = [
  [
    'reservada',
    'sea|var|fn|regla|estructura|si|sino|para|en|devuelve' +
      '|cierto|falso|no|con',
  ],
  ['nombre', `[${LETRA}][${LETRA}0-9]*`],
  ['entero', '0|[1-9](_?[0-9])*'],
  ['real', `${CIFRAS}\\.${CIFRAS}([eE][+\\-]?[0-9]+)?`],
  ['texto', '"([^"\\\\\n\r]|\\\\[^\n\r])*"'],
  [
    'símbolo',
    '\\->|\\.\\.|==|!=|<=|>=|\\+\\+' +
      '|\\+|\\-|\\*|/|%|<|>|=|\\(|\\)|{|}|,|:|;|\\.',
  ],
  ['hueco', '[ \t\n\r]+|#[^\n\r]*'],
];
// endregion

export const leidas = (): [string, Expresion][] =>
  REGLAS.map(([clase, expresion]) => [clase, leer(expresion)]);
