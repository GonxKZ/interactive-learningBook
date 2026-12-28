/** Una clase, lo que se ha declarado en ella y por qué línea se va preguntando. */

/** En el orden en que se declaran. `otro` es cualquier constructor que no sea de los especiales. */
export const FUNCIONES = [
  'defecto',
  'otro',
  'destructor',
  'copia',
  'asigna-copia',
  'mueve',
  'asigna-mueve',
] as const;
export type Funcion = (typeof FUNCIONES)[number];

/** Las seis que puede poner el compilador, en el orden de las líneas que las usan. */
export const ESPECIALES = [
  'defecto',
  'copia',
  'asigna-copia',
  'mueve',
  'asigna-mueve',
  'destructor',
] as const;
export type Especial = (typeof ESPECIALES)[number];

export interface Configuracion {
  readonly declaradas: readonly Funcion[];
}

export interface Estado extends Configuracion {
  /** Cuántas líneas se han mirado. */
  readonly miradas: number;
}

export interface Accion {
  readonly tipo: 'mirar';
}

/** Quién pone una función, o por qué no se puede usar. */
export type Quien = 'tu' | 'compilador' | 'eliminada' | 'no-esta';

export type Resultado = 'nace' | 'copia' | 'mueve' | 'muere' | 'no-compila';

export type Suceso =
  | {
      readonly tipo: 'mirada';
      readonly funcion: Especial;
      readonly quien: Quien;
      /** La que se usa en su lugar, si no está. */
      readonly enSuLugar: Especial | null;
      readonly resultado: Resultado;
      /** Las declaradas que hacen que falte. */
      readonly porque: readonly Funcion[];
    }
  | { readonly tipo: 'acabado' };
