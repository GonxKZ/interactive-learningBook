/**
 * Ontología bilingüe: las palabras del libro, en español y en inglés, y lo que significan de verdad.
 */
import type { TipoDeRelacion } from '../anatomia/relacion.ts';
import type { Cita, IdTermino } from '../compartido/identificadores.ts';

export const LENGUAJES_COMPARADOS = ['c', 'cpp', 'java', 'python', 'rust', 'cuda'] as const;
export type LenguajeComparado = (typeof LENGUAJES_COMPARADOS)[number];

/** Palabra que parece significar lo mismo y no lo significa. */
export interface FalsoAmigo {
  readonly palabra: string;
  readonly idioma: 'es' | 'en';
  readonly aclaracion: string;
}

/** Cómo aparece la idea en un lenguaje concreto, o por qué no existe en él. */
export interface EnUnLenguaje {
  readonly como: string;
  /** Fragmento mínimo, si ayuda. */
  readonly codigo?: string;
}

export interface TerminoVecino {
  readonly termino: IdTermino;
  readonly tipo: TipoDeRelacion;
  readonly explicacion: string;
}

export interface Termino {
  readonly id: IdTermino;
  readonly nombre: string;
  readonly ingles: string;
  /** Otras formas con las que aparece en el texto, en cualquiera de los dos idiomas. */
  readonly variantes: readonly string[];
  /** Qué hacía falta nombrar: la situación en la que no tener la palabra causa un problema. */
  readonly necesidad: string;
  /** Definición exacta, sin mentiras piadosas. */
  readonly definicion: string;
  /** Dónde deja de valer la explicación sencilla. */
  readonly frontera: string;
  readonly falsosAmigos: readonly FalsoAmigo[];
  readonly lenguajes: Partial<Readonly<Record<LenguajeComparado, EnUnLenguaje>>>;
  readonly vecinos: readonly TerminoVecino[];
  readonly citas: readonly [Cita, ...Cita[]];
}

/** Da por bueno un término escrito a mano; existe para que el compilador lo compruebe donde se escribe. */
export function definirTermino(termino: Termino): Termino {
  return termino;
}
