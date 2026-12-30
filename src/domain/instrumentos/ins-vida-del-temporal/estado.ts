/** Un faro que no tiene nombre, lo que se le ata y por qué línea va el programa. */

/** De cuántas maneras se puede guardar lo que da `encender()`. */
export const FORMAS = [
  'suelto',
  'directa',
  'campo',
  'funcion',
  'llaves',
  'parentesis',
  'new',
  'valor',
  'bucle',
] as const;
export type Forma = (typeof FORMAS)[number];

export type Edicion = 'cpp20' | 'cpp23';

export interface Configuracion {
  readonly forma: Forma;
  readonly edicion: Edicion;
}

/**
 * Los momentos del programa. `nacer` y `ligar` pasan dentro de la primera línea, `acabar` es su punto y coma, y `cerrar`,
 * la llave en la que acaba lo que se ha declarado.
 */
export type Momento = 'nacer' | 'ligar' | 'acabar' | 'mirar' | 'cerrar';

export interface Estado extends Configuracion {
  /** Cuántos momentos han pasado. */
  readonly pasados: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'pasa';
      readonly momento: Momento;
      readonly forma: Forma;
      readonly edicion: Edicion;
      /** Si el faro sigue encendido después de este momento. */
      readonly encendido: boolean;
      /** Si es ahora cuando se apaga. */
      readonly seApaga: boolean;
    }
  | { readonly tipo: 'acabado' };
