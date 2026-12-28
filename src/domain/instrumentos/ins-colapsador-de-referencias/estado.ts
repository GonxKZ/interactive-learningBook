/** Una maleta que pasa por `mostrador` camino de `facturar`, y por dónde va el compilador. */

/** Lo que se le pasa a `mostrador`. */
export const ARGUMENTOS = ['azul', 'fija', 'temporal', 'movida'] as const;
export type Argumento = (typeof ARGUMENTOS)[number];

/** Cómo está escrito su parámetro. */
export const PARAMETROS = ['T', 'T&', 'T const&', 'T&&', 'T const&&'] as const;
export type Parametro = (typeof PARAMETROS)[number];

/** Cómo se la da a `facturar`. */
export const ENTREGAS = ['nombre', 'forward', 'move'] as const;
export type Entrega = (typeof ENTREGAS)[number];

export interface Configuracion {
  readonly argumento: Argumento;
  readonly parametro: Parametro;
  /** `null` si solo interesa cómo la recibe `mostrador`. */
  readonly entrega: Entrega | null;
}

export type Fase =
  'mirar' | 'deducir' | 'poner' | 'juntar' | 'ligar' | 'entregar' | 'juntar-la-entrega' | 'facturar';

export interface Estado extends Configuracion {
  /** Cuántas fases se han hecho, de las que tiene esta maleta. */
  readonly hechas: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | { readonly tipo: 'hecha'; readonly fase: Fase; readonly configuracion: Configuracion }
  | { readonly tipo: 'acabada' };
