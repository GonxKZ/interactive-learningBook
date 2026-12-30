/** Cómo se escribe `maximo` en cada lenguaje. */
import { LENGUAJES } from '../comun/frases.ts';
import { COPIAS_DE_CPP, COPIAS_DE_RUST, LLAMADAS_DE_JAVA } from './copias.ts';
import type { Compilador, Tipo } from './tipos.ts';

export const nombreDe = (compilador: Compilador): string => LENGUAJES[compilador];

export const tipoEn = (compilador: Compilador, tipo: Tipo): string =>
  ({ cpp: COPIAS_DE_CPP, rust: COPIAS_DE_RUST, java: LLAMADAS_DE_JAVA })[compilador][tipo].tipo;

export const DEFINICIONES: Readonly<Record<Compilador, string>> = {
  cpp: 'template <class T> T maximo(T a, T b) { return a < b ? b : a; }',
  rust: 'fn maximo<T: PartialOrd>(a: T, b: T) -> T { if a < b { b } else { a } }',
  java: 'static <T extends Comparable<T>> T maximo(T a, T b) { return a.compareTo(b) < 0 ? b : a; }',
};

/** Cómo se llama a un tipo cuando se habla de los tres lenguajes a la vez. */
export const enGeneral = (tipo: Tipo): string => (tipo === 'texto' ? 'textos' : `\`${tipo}\``);

export const extensionDe = (compilador: Compilador): string =>
  ({ cpp: 'cpp', rust: 'rs', java: 'java' })[compilador];
