/**
 * Una tabla del libro, por dentro. Lo impreso está en el capítulo; aquí está lo que se lee al tocar cada
 * fila: qué causa lo que dice, qué pasa después, qué habría pasado sin ello y en qué casos cambia.
 */
import type { Cita, IdEjemplo } from '../compartido/identificadores.ts';

/** La línea de una ejecución guardada en la que se ve lo que se cuenta. */
export interface Visto {
  readonly ejemplo: IdEjemplo;
  readonly linea: string;
}

export interface CasoDeFila {
  readonly cuando: string;
  readonly pasa: string;
  /** `null` si no se ha ejecutado. Entonces el texto lo dice. */
  readonly visto: Visto | null;
}

export interface FilaExplicada {
  readonly id: string;
  /** Lo que está impreso en su primera celda. Por aquí se encuentra la fila. */
  readonly rotulo: string;
  readonly provoca: string;
  /** Lo que ocurre a partir de ahí, en orden. */
  readonly despues: readonly [string, ...string[]];
  readonly sinEllo: string;
  readonly casos: readonly [CasoDeFila, ...CasoDeFila[]];
  readonly relaciones: readonly { readonly hacia: string; readonly explicacion: string }[];
  readonly citas: readonly [Cita, ...Cita[]];
}

export interface TablaExplicada {
  readonly id: `tab-${string}`;
  /** Archivo del capítulo en el que está impresa. */
  readonly capitulo: string;
  readonly titulo: string;
  readonly filas: readonly [FilaExplicada, ...FilaExplicada[]];
}
