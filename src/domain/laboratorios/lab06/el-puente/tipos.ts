/** Los datos de la mesa: qué clases se compilan y qué líneas las usan. */
import type { NombreDePrograma, Valor, Vista } from './programas.ts';

/** Una línea que llama a un método del objeto, con una variable declarada de una manera. */
export type Linea = { readonly como: Vista } & (
  { readonly metodo: 'dame' } | { readonly metodo: 'poner' | 'compareTo'; readonly argumento: Valor }
);

export interface Configuracion {
  readonly programa: NombreDePrograma;
  /** Falso para ver qué pasaría si `javac` no añadiera los puentes. */
  readonly puentes: boolean;
  readonly lineas: readonly Linea[];
}
