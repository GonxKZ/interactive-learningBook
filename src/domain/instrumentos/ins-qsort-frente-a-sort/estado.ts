/** Ocho notas, quién las ordena y cómo compara, y cuántas parejas se han comparado. */

/** Con `qsort`, la función lee cada nota como un `int` o, por error, como un `double`. Con `std::sort` se usa el `<`. */
export const MANERAS = ['qsort', 'qsort-double', 'sort'] as const;
export type Manera = (typeof MANERAS)[number];

export const NOMBRES_DE_LISTA = ['las-del-programa', 'en-orden', 'al-reves'] as const;
export type Lista = (typeof NOMBRES_DE_LISTA)[number];
export const LISTAS: Readonly<Record<Lista, readonly number[]>> = {
  'las-del-programa': [5, 3, 9, 1, 7, 2, 8, 4],
  'en-orden': [1, 2, 3, 4, 5, 7, 8, 9],
  'al-reves': [9, 8, 7, 5, 4, 3, 2, 1],
};

export interface Configuracion {
  readonly manera: Manera;
  readonly lista: Lista;
}

export interface Estado extends Configuracion {
  /** Las parejas que se han comparado, y una más cuando ya se han colocado todas. */
  readonly pasos: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

/** El sitio que ocupa en el array, o `fuera` si la función lo ha sacado de él. */
export type Sitio = number | 'fuera';

/** Dos notas que se comparan, y cómo está todo mientras tanto. */
export interface Pareja {
  readonly uno: Sitio;
  readonly otro: Sitio;
  /** Los dos números que ve la comparación. */
  readonly lee: readonly [number, number];
  /** Las dos notas de verdad. */
  readonly notas: readonly [number, number];
  /** La que dice que va antes. */
  readonly antes: number;
  /** Con un hueco donde estaba la que se ha sacado. */
  readonly array: readonly (number | null)[];
  /** Lo que hay en el sitio aparte, cada cosa debajo del sitio del array que le toca. */
  readonly aparte: readonly (number | null)[];
}

export type Suceso =
  | {
      readonly tipo: 'comparadas';
      readonly manera: Manera;
      readonly pareja: Pareja;
      readonly cambia: { readonly array: boolean; readonly aparte: boolean };
    }
  | {
      readonly tipo: 'colocadas';
      readonly manera: Manera;
      readonly array: readonly number[];
      readonly enOrden: boolean;
      readonly cambia: { readonly array: boolean; readonly aparte: boolean };
    }
  | { readonly tipo: 'acabado' };
