/**
 * Qué es una regla de estilo y con qué trabaja.
 *
 * Una regla recibe los bloques ya leídos y devuelve marcas: tramos del texto de un bloque con un mensaje
 * que dice qué le pasa a ese fragmento. La revisión traduce después cada marca a una posición del archivo.
 */
import type { Bloque, Gravedad } from './documento.ts';
import type { Lectura, Tramo } from './lectura.ts';

export type Familia =
  'formulas' | 'construcciones' | 'vocabulario' | 'tipografia' | 'ritmo' | 'jerga' | 'excepciones';

/** Lo que cuenta la guía de cada regla. */
export interface Descripcion {
  /** Nombre estable, el que se escribe en una excepción: `prosa-permite triada: …`. */
  readonly id: string;
  readonly gravedad: Gravedad;
  readonly familia: Familia;
  /** Qué detecta, en una frase. */
  readonly detecta: string;
  /** Por qué le molesta al lector. */
  readonly porQue: string;
  /** Cómo se arregla. */
  readonly arreglo: string;
}

export interface BloqueLeido extends Lectura {
  readonly indice: number;
  readonly bloque: Bloque;
  /** Las frases de la voz del autor. */
  readonly frases: readonly Tramo[];
}

export interface Contexto {
  /** Nivel del titular que la página ya pone encima del texto. */
  readonly nivelDePartida: number;
  /** Palabras que la ontología del libro presenta y explica, en minúsculas. */
  readonly terminos: ReadonlySet<string>;
}

export interface Marca extends Tramo {
  readonly bloque: BloqueLeido;
  readonly mensaje: string;
}

export interface Regla extends Descripcion {
  readonly buscar: (bloques: readonly BloqueLeido[], contexto: Contexto) => readonly Marca[];
}
