/**
 * El programa bajado a pasos sencillos, como lo hace `rustc` antes de comprobar los préstamos (MIR).
 *
 * Cada expresión se parte en asignaciones a sitios, con temporales, y el flujo queda en un grafo de pasos.
 * Las regiones son números: el conjunto de pasos que ocupa cada una se calcula en `comprobar.ts`.
 */

export type Region = number;
/** La región que dura todo el programa. */
export const ESTATICA: Region = 0;

export type Tipo =
  | { readonly clase: 'i32' }
  | { readonly clase: 'usize' }
  /** Un número del que todavía no se sabe si es `i32` o `usize`. La celda se resuelve al bajar el programa. */
  | { readonly clase: 'entero'; readonly celda: number }
  | { readonly clase: 'bool' }
  | { readonly clase: 'nada' }
  | { readonly clase: 'string' }
  /** Un trozo de texto. No tiene un tamaño fijo, y solo se ve detrás de una referencia. */
  | { readonly clase: 'str' }
  | { readonly clase: 'vec'; readonly de: Tipo }
  | { readonly clase: 'box'; readonly de: Tipo }
  | { readonly clase: 'estructura'; readonly nombre: string; readonly regiones: readonly Region[] }
  | { readonly clase: 'referencia'; readonly exclusiva: boolean; readonly region: Region; readonly a: Tipo };

/** Un trozo del camino desde una variable hasta un sitio: seguir un puntero o entrar en un campo. */
export type Tramo =
  /** Seguir una referencia compartida, una exclusiva o una caja. No es lo mismo a la hora de prestar. */
  | {
      readonly paso: 'seguir';
      readonly por: 'compartida' | 'exclusiva' | 'caja';
      readonly region: Region | null;
    }
  /** `lleva`: en el tipo del campo hay algún préstamo. */
  | { readonly paso: 'campo'; readonly campo: string; readonly lleva: boolean };

export interface Sitio {
  readonly local: number;
  readonly camino: readonly Tramo[];
}

export interface Local {
  /** El nombre que le puso el programa, o `null` si es un temporal. */
  readonly nombre: string | null;
  readonly tipo: Tipo;
  readonly cambia: boolean;
  readonly parametro: boolean;
  readonly linea: number;
}

export type Operando =
  { readonly clase: 'constante' } | { readonly clase: 'copiar' | 'mover'; readonly sitio: Sitio };

/** Un préstamo tal como se escribe. `en-dos-fases` son los del RFC 2025: se reservan antes de usarse. */
export type ModoDePrestar = 'compartido' | 'exclusivo' | 'en-dos-fases';

export type Valor =
  | { readonly clase: 'usar'; readonly operando: Operando }
  | {
      readonly clase: 'prestar';
      readonly modo: ModoDePrestar;
      readonly region: Region;
      readonly sitio: Sitio;
    }
  /**
   * Suma, compara, junta campos o construye un vector: gasta sus operandos y da un valor nuevo. Con `desborda`, el
   * resultado puede no caber, y entonces el programa se para ahí.
   */
  | { readonly clase: 'juntar'; readonly operandos: readonly Operando[]; readonly desborda: boolean };

export type Paso = { readonly linea: number } & (
  | { readonly clase: 'asignar'; readonly a: Sitio; readonly valor: Valor }
  | {
      readonly clase: 'llamar';
      readonly a: Sitio;
      readonly argumentos: readonly Operando[];
    }
  /** Se ejecuta el destructor de lo que haya en un sitio, si hay algo. `cambia` dice que es para poner otro valor. */
  | { readonly clase: 'destruir'; readonly sitio: Sitio; readonly cambia: boolean }
  /** La variable deja de existir. */
  | { readonly clase: 'acabar'; readonly local: number }
  | { readonly clase: 'elegir'; readonly operando: Operando }
  | { readonly clase: 'devolver' }
  | { readonly clase: 'nada' }
);

/**
 * Por qué una región tiene que durar más que otra: se devuelve, se entrega a una función, se guarda en una variable, es
 * un paso intermedio que nadie ha escrito, o es el tipo de un parámetro.
 */
export type Motivo = 'devolver' | 'argumento' | 'guardar' | 'paso' | 'parametro';

/** `mayor` dura por lo menos lo que `menor`. La línea es la que lo exige. */
export interface Dura {
  readonly mayor: Region;
  readonly menor: Region;
  readonly linea: number;
  /** El paso en el que se exige: el que recibe el valor, o el que lo entrega. */
  readonly paso: number;
  readonly motivo: Motivo;
}

/** Un paso y otro al que se puede ir desde él. */
export interface Arista {
  readonly de: number;
  readonly a: number;
}

export interface Cuerpo {
  readonly nombre: string;
  readonly locales: readonly Local[];
  readonly pasos: readonly Paso[];
  /** A qué pasos se puede ir desde cada uno. */
  readonly siguientes: readonly (readonly number[])[];
  /** Dónde se cierra cada bloque, y qué saltos pasan por justo antes de la llave y por justo después. */
  readonly llaves: readonly {
    readonly linea: number;
    readonly antes: readonly Arista[];
    readonly despues: readonly Arista[];
  }[];
  readonly regiones: number;
  readonly duran: readonly Dura[];
  /**
   * Las regiones que están detrás de un `&mut`. Escribiendo a través de él se les puede meter un préstamo sin tocar la
   * variable que las lleva en su tipo.
   */
  readonly detrasDeMut: ReadonlySet<Region>;

  /** Lo que se sabe de las regiones de la firma sin mirar el cuerpo. */
  readonly sabidas: readonly { readonly mayor: Region; readonly menor: Region }[];
  /** Las regiones de cada parámetro dentro de la función, y la de la firma con la que coincide cada una. */
  readonly recibidas: readonly {
    readonly region: Region;
    readonly firma: Region;
    /** El parámetro, por su número de variable. */
    readonly local: number;
  }[];
  /** Usa algo mal declarado, así que `rustc` no llega a comprobar sus préstamos. */
  readonly estropeado: boolean;
  /** Regiones que vienen de la firma, con su nombre si lo tienen. Van antes las que no salen en ningún parámetro. */
  readonly universales: readonly {
    readonly region: Region;
    readonly nombre: string | null;
  }[];
}

export const esCopia = (tipo: Tipo): boolean => {
  switch (tipo.clase) {
    case 'i32':
    case 'usize':
    case 'entero':
    case 'bool':
    case 'nada':
      return true;
    case 'referencia':
      return !tipo.exclusiva;
    case 'string':
    case 'str':
    case 'vec':
    case 'box':
    case 'estructura':
      return false;
  }
};

export const regionesDe = (tipo: Tipo): readonly Region[] => {
  switch (tipo.clase) {
    case 'i32':
    case 'usize':
    case 'entero':
    case 'bool':
    case 'nada':
    case 'string':
    case 'str':
      return [];
    case 'vec':
    case 'box':
      return regionesDe(tipo.de);
    case 'estructura':
      return tipo.regiones;
    case 'referencia':
      return [tipo.region, ...regionesDe(tipo.a)];
  }
};

/** ¿Hay que ejecutar algo cuando muere un valor de este tipo? */
export const seDestruye = (tipo: Tipo, campos: (nombre: string) => readonly Tipo[]): boolean => {
  switch (tipo.clase) {
    case 'string':
    case 'vec':
    case 'box':
      return true;
    case 'estructura':
      return campos(tipo.nombre).some((campo) => seDestruye(campo, campos));
    case 'i32':
    case 'usize':
    case 'entero':
    case 'bool':
    case 'nada':
    case 'str':
    case 'referencia':
      return false;
  }
};
