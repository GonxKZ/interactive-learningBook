/** Una duración, la unidad a la que se quiere pasar y cuántas maneras de pasarla se han probado. */

/** De menor a mayor. Cada una es un número entero de las anteriores. */
export const UNIDADES = ['ms', 's', 'min', 'h'] as const;
export type Unidad = (typeof UNIDADES)[number];

/** Las seis líneas, en el orden en el que se prueban. */
export const MANERAS = ['sola', 'decimales', 'cast', 'floor', 'round', 'ceil'] as const;
export type Manera = (typeof MANERAS)[number];

export interface Configuracion {
  /** Cuántas hay, en la unidad `de`. */
  readonly cuenta: number;
  readonly de: Unidad;
  readonly a: Unidad;
}

export interface Estado extends Configuracion {
  readonly probadas: number;
}

export interface Accion {
  readonly tipo: 'probar';
}

export type Suceso =
  | {
      readonly tipo: 'probada';
      readonly manera: Manera;
      readonly tiempo: Configuracion;
      /** La cuenta que sale, o `null` si no compila. */
      readonly sale: number | null;
    }
  | { readonly tipo: 'acabado' };
