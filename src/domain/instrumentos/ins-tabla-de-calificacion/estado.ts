/** Dos punteros seguidos y una letra, con un candado en cada sitio que puede ser constante. */

/**
 * Lo que está cerrado en un `char**`: nada, el puntero de en medio, la letra o los dos. El que falta, el del propio
 * nombre, no cuenta, porque al convertir se copia.
 */
export const TIPOS = ['abierto', 'medio', 'letra', 'cerrado'] as const;
export type Tipo = (typeof TIPOS)[number];

export const LENGUAJES = ['cpp', 'c'] as const;
export type Lenguaje = (typeof LENGUAJES)[number];

export interface Configuracion {
  readonly de: Tipo;
  readonly a: Tipo;
  readonly lenguaje: Lenguaje;
}

/** Las cuatro líneas del programa. */
export const LINEAS = ['convertir', 'escribir-por-q', 'mover-p', 'escribir-por-p'] as const;
export type Linea = (typeof LINEAS)[number];

/** Lo que se puede cambiar: las dos letras y el puntero que está en medio. */
export type Objeto = 'letra' | 'otra' | 'p';

export interface Estado extends Configuracion {
  readonly hechas: readonly Linea[];
  /** A qué letra lleva `p`. */
  readonly p: 'letra' | 'otra';
  readonly letra: string;
  readonly otra: string;
  /** Lo que era constante y ha cambiado. Con eso se acaba. */
  readonly rota: Objeto | null;
}

export interface Accion {
  readonly tipo: 'ejecutar';
  readonly cual: Linea;
}

export type Suceso =
  | {
      readonly tipo: 'ejecutada';
      readonly cual: Linea;
      readonly de: Tipo;
      readonly a: Tipo;
      readonly lenguaje: Lenguaje;
      /** Lo que ha cambiado, y si no se podía. */
      readonly cambia: Objeto | null;
      readonly rota: boolean;
    }
  | { readonly tipo: 'no-compila'; readonly cual: Linea; readonly de: Tipo; readonly a: Tipo }
  | { readonly tipo: 'falta-q'; readonly cual: Linea }
  | { readonly tipo: 'ya-hecha'; readonly cual: Linea }
  | { readonly tipo: 'acabada' };
