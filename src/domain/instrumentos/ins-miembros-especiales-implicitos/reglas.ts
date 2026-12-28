/** Lo que hace el compilador con las funciones que no se declaran. */
import type { Especial, Funcion, Quien, Resultado } from './estado.ts';

/** Las declaradas que quitan cada una. Al destructor no lo quita nadie. */
const LA_QUITAN: Readonly<Record<Especial, readonly Funcion[]>> = {
  defecto: ['otro', 'copia', 'mueve'],
  copia: ['mueve', 'asigna-mueve'],
  'asigna-copia': ['mueve', 'asigna-mueve'],
  mueve: ['destructor', 'copia', 'asigna-copia', 'asigna-mueve'],
  'asigna-mueve': ['destructor', 'copia', 'asigna-copia', 'mueve'],
  destructor: [],
};

export const quienLaQuita = (funcion: Especial, declaradas: readonly Funcion[]): readonly Funcion[] =>
  LA_QUITAN[funcion].filter((otra) => declaradas.includes(otra));

export function quienPone(funcion: Especial, declaradas: readonly Funcion[]): Quien {
  if (declaradas.includes(funcion)) return 'tu';
  if (quienLaQuita(funcion, declaradas).length === 0) return 'compilador';
  // Las copias quedan declaradas y sin poder usarse. Las demás no están, y es como si nadie las hubiera nombrado.
  return funcion === 'copia' || funcion === 'asigna-copia' ? 'eliminada' : 'no-esta';
}

const EN_SU_LUGAR: Readonly<Partial<Record<Especial, Especial>>> = {
  mueve: 'copia',
  'asigna-mueve': 'asigna-copia',
};

/** Un movimiento que no está se hace con la copia, que también acepta lo que se va a tirar. */
export const enSuLugar = (funcion: Especial, declaradas: readonly Funcion[]): Especial | null =>
  quienPone(funcion, declaradas) === 'no-esta' ? (EN_SU_LUGAR[funcion] ?? null) : null;

const HACE: Readonly<Record<Especial, Resultado>> = {
  defecto: 'nace',
  copia: 'copia',
  'asigna-copia': 'copia',
  mueve: 'mueve',
  'asigna-mueve': 'mueve',
  destructor: 'muere',
};

export function loQuePasa(funcion: Especial, declaradas: readonly Funcion[]): Resultado {
  const usada = enSuLugar(funcion, declaradas) ?? funcion;
  const quien = quienPone(usada, declaradas);
  return quien === 'tu' || quien === 'compilador' ? HACE[usada] : 'no-compila';
}
