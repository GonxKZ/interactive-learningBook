/** Unas partes, la manera de juntarlas y hasta dónde se han colocado en la memoria. */

export const FORMAS = ['struct', 'tuple', 'variant', 'optional'] as const;
export type Forma = (typeof FORMAS)[number];

export const TIPOS = ['bool', 'char', 'short', 'int', 'double', 'string'] as const;
export type Tipo = (typeof TIPOS)[number];

export interface Configuracion {
  readonly forma: Forma;
  /** Entre una y tres. Un `optional` solo usa la primera. */
  readonly partes: readonly Tipo[];
  /** Los bytes que caben a lo ancho del dibujo, para que dos historias se comparen a la misma escala. */
  readonly escala: number;
}

export interface Estado extends Configuracion {
  /** Cuántos trozos se han puesto ya, contando el índice y el relleno del final. */
  readonly puestos: number;
}

export interface Accion {
  readonly tipo: 'poner';
}

/** Lo que se va poniendo en la memoria. */
export type Trozo =
  | {
      readonly clase: 'parte';
      /** Cuál es, contando desde cero en el orden en que se escriben. */
      readonly cual: number;
      readonly tipo: Tipo;
      readonly desde: number;
      readonly mide: number;
      /** Los bytes que se dejan sin usar delante de ella. */
      readonly salta: number;
    }
  | { readonly clase: 'indice' | 'bandera'; readonly desde: number; readonly mide: 1 }
  | { readonly clase: 'final'; readonly desde: number; readonly mide: number; readonly alineacion: number };

export type Suceso =
  | {
      readonly tipo: 'puesto';
      readonly trozo: Trozo;
      readonly forma: Forma;
      readonly primero: boolean;
    }
  | { readonly tipo: 'acabado' };
