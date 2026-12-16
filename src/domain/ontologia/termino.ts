/**
 * Ontología bilingüe: las palabras del libro, en español y en inglés, y lo que significan de verdad.
 */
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
export type EnUnLenguaje =
  | {
      readonly como: string;
      /** Fragmento mínimo, si ayuda. */
      readonly codigo?: string;
    }
  | { readonly noExiste: string };

export const VINCULOS_ENTRE_TERMINOS = [
  'es-un',
  'parte-de',
  'se-implementa-con',
  'presupone',
  'se-distingue-de',
  'alternativa-a',
] as const;
export type VinculoEntreTerminos = (typeof VINCULOS_ENTRE_TERMINOS)[number];

/**
 * Cómo se lee cada vínculo desde sus dos extremos. Son relaciones entre ideas, no entre piezas: una
 * instancia es un tipo de objeto, pero no «entrega datos a» un objeto.
 */
export const LECTURAS_ENTRE_TERMINOS: Readonly<
  Record<VinculoEntreTerminos, { readonly directa: string; readonly inversa: string }>
> = {
  'es-un': { directa: 'es un tipo de', inversa: 'tiene como caso particular' },
  'parte-de': { directa: 'forma parte de', inversa: 'se compone de' },
  'se-implementa-con': { directa: 'se implementa con', inversa: 'sirve para implementar' },
  presupone: { directa: 'no se entiende sin', inversa: 'hace falta para entender' },
  'se-distingue-de': { directa: 'no es lo mismo que', inversa: 'no es lo mismo que' },
  'alternativa-a': { directa: 'es una alternativa a', inversa: 'es una alternativa a' },
};

export interface TerminoVecino {
  readonly termino: IdTermino;
  readonly vinculo: VinculoEntreTerminos;
  readonly explicacion: string;
}

export interface Termino {
  readonly id: IdTermino;
  readonly nombre: string;
  readonly ingles: string;
  /**
   * Otras formas con las que aparece en el texto, en cualquiera de los dos idiomas. Solo las que no
   * puedan confundirse: se buscan en el texto corriente para descubrir palabras sin explicar.
   */
  readonly variantes: readonly string[];
  /** Qué hacía falta nombrar: la situación en la que no tener la palabra causa un problema. */
  readonly necesidad: string;
  /** Definición exacta, sin mentiras piadosas. */
  readonly definicion: string;
  /** Dónde deja de valer la explicación sencilla. */
  readonly frontera: string;
  readonly falsosAmigos: readonly FalsoAmigo[];
  /** Los seis lenguajes, sin huecos; `null` si la idea no depende de ninguno, como un transistor. */
  readonly lenguajes: Readonly<Record<LenguajeComparado, EnUnLenguaje>> | null;
  readonly vecinos: readonly TerminoVecino[];
  readonly citas: readonly [Cita, ...Cita[]];
}

/** Da por bueno un término escrito a mano; existe para que el compilador lo compruebe donde se escribe. */
export function definirTermino(termino: Termino): Termino {
  return termino;
}
