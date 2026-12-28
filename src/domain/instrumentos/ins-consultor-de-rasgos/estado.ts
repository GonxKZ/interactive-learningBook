/** Un tipo por capas, de fuera adentro, y las preguntas que ya ha contestado. */

export const BASES = [
  'int',
  'bool',
  'char',
  'double',
  'string',
  'unique_ptr<int>',
  'vector<unique_ptr<int>>',
] as const;
export type Base = (typeof BASES)[number];

/** `referencia` es `&`, y `de-lo-que-se-va`, `&&`. */
export type Capa = 'const' | 'puntero' | 'referencia' | 'de-lo-que-se-va';

/** Lo que envuelve a la base, empezando por lo de fuera. */
export interface Tipo {
  readonly base: Base;
  readonly capas: readonly Capa[];
}

/** En el orden en el que se preguntan. */
export const RASGOS = [
  'is_const',
  'is_reference',
  'is_pointer',
  'is_class',
  'is_integral',
  'is_arithmetic',
  'is_same',
  'is_copy_constructible',
] as const;
export type Rasgo = (typeof RASGOS)[number];

export interface Configuracion extends Tipo {
  /** Si se puede quitar lo de fuera, que se explica más adelante que las preguntas. */
  readonly seQuita: boolean;
}

export interface Estado extends Configuracion {
  readonly hechas: number;
  /** Las respuestas que han cambiado con lo último que se ha quitado. */
  readonly cambian: readonly Rasgo[];
}

export type Accion = { readonly tipo: 'preguntar' } | { readonly tipo: 'quitar' };

export type Suceso =
  | { readonly tipo: 'contestada'; readonly rasgo: Rasgo; readonly de: Tipo; readonly dice: boolean }
  | {
      readonly tipo: 'quitada';
      readonly capa: Capa;
      /** Lo que queda. */
      readonly queda: Tipo;
      readonly cambian: readonly Rasgo[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };
