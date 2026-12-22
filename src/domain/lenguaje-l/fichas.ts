/**
 * Las fichas (*tokens*) de L: palabras reservadas, palabras blandas, literales y símbolos.
 */
import { codigo } from './errores.ts';
import type { Tramo } from './posicion.ts';

export const PALABRAS_RESERVADAS = [
  'sea',
  'var',
  'fn',
  'regla',
  'estructura',
  'si',
  'sino',
  'para',
  'en',
  'devuelve',
  'cierto',
  'falso',
  'no',
  'con',
] as const;
export type PalabraReservada = (typeof PALABRAS_RESERVADAS)[number];

/** Son operadores detrás de una expresión completa. En cualquier otro sitio son nombres corrientes. */
export const PALABRAS_BLANDAS = ['y', 'o'] as const;

/** De más largo a más corto. Entre dos símbolos que empiezan igual gana el primero que encaje. */
export const SIMBOLOS = [
  '->',
  '..',
  '==',
  '!=',
  '<=',
  '>=',
  '++',
  '+',
  '-',
  '*',
  '/',
  '%',
  '<',
  '>',
  '=',
  '(',
  ')',
  '{',
  '}',
  ',',
  ':',
  ';',
  '.',
] as const;
export type Simbolo = (typeof SIMBOLOS)[number];

export type ClaseDeFicha = PalabraReservada | Simbolo | 'nombre' | 'entero' | 'real' | 'texto' | 'fin';

/** La regla del léxico que ganó. En un empate de longitud gana la que está antes en esta lista. */
export const REGLAS_LEXICAS = [
  'palabra-reservada',
  'palabra-blanda',
  'nombre',
  'real',
  'entero',
  'texto',
  'simbolo',
] as const;
export type ReglaLexica = (typeof REGLAS_LEXICAS)[number];

export interface Ficha {
  readonly clase: ClaseDeFicha;
  /** Tal como está escrita en el programa. */
  readonly lexema: string;
  readonly tramo: Tramo;
  /** `null` en la ficha que marca el final. */
  readonly regla: ReglaLexica | null;
  /**
   * Lo que vale un literal: las cifras de un entero sin sus separadores, el número de un real, el contenido
   * de un texto con los escapes ya resueltos. `null` en las demás.
   */
  readonly valor: string | number | null;
}

const RESERVADAS: ReadonlySet<string> = new Set(PALABRAS_RESERVADAS);
const BLANDAS: ReadonlySet<string> = new Set(PALABRAS_BLANDAS);

export const esReservada = (palabra: string): palabra is PalabraReservada => RESERVADAS.has(palabra);
export const esBlanda = (palabra: string): boolean => BLANDAS.has(palabra);

/** Cómo se nombra una ficha en un mensaje. */
export const decirFicha = ({ clase, lexema }: Pick<Ficha, 'clase' | 'lexema'>): string =>
  clase === 'fin' ? 'el final del programa' : codigo(lexema);
