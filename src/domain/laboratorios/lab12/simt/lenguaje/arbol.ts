/**
 * El CUDA reducido de la mesa: un kernel con `int`, vectores, `if`, bucles, `return`, barreras y
 * atómicos. Todo lo que admite es CUDA de verdad, así que el mismo texto se compila con nvcc y se
 * compara con la GPU.
 */

/** El trozo del texto que ocupa algo: su línea, contada desde 1, y sus caracteres. */
export interface Lugar {
  readonly linea: number;
  readonly desde: number;
  readonly hasta: number;
}

export const INDICES = ['threadIdx.x', 'blockIdx.x', 'blockDim.x', 'gridDim.x'] as const;
export type Indice = (typeof INDICES)[number];

export const ATOMICAS = [
  'atomicAdd',
  'atomicSub',
  'atomicMin',
  'atomicMax',
  'atomicExch',
  'atomicCAS',
] as const;
export type Atomica = (typeof ATOMICAS)[number];

export const FUNCIONES = ['min', 'max', 'abs'] as const;
export type Funcion = (typeof FUNCIONES)[number];

export type OperadorBinario =
  | '+'
  | '-'
  | '*'
  | '/'
  | '%'
  | '<<'
  | '>>'
  | '&'
  | '|'
  | '^'
  | '<'
  | '<='
  | '>'
  | '>='
  | '=='
  | '!='
  | '&&'
  | '||';

export type OperadorUnario = '-' | '!' | '~';

/** Un vector: de la memoria global, si es un parámetro, o de la compartida del bloque. */
export interface RefDeVector {
  readonly espacio: 'global' | 'compartida';
  /** Posición entre los vectores de su espacio. */
  readonly numero: number;
}

export type Expresion =
  | { readonly tipo: 'numero'; readonly valor: number }
  /** Una variable local; `sitio` es su posición en el banco de registros del carril. */
  | { readonly tipo: 'variable'; readonly sitio: number }
  /** Un parámetro `int` del kernel, igual para todos los hilos. */
  | { readonly tipo: 'parametro'; readonly numero: number }
  | { readonly tipo: 'indice'; readonly cual: Indice }
  | { readonly tipo: 'elemento'; readonly vector: RefDeVector; readonly posicion: Expresion }
  | { readonly tipo: 'unaria'; readonly operador: OperadorUnario; readonly operando: Expresion }
  | {
      readonly tipo: 'binaria';
      readonly operador: OperadorBinario;
      readonly izquierda: Expresion;
      readonly derecha: Expresion;
    }
  | {
      readonly tipo: 'eleccion';
      readonly condicion: Expresion;
      readonly si: Expresion;
      readonly no: Expresion;
    }
  | { readonly tipo: 'funcion'; readonly cual: Funcion; readonly argumentos: readonly Expresion[] }
  | {
      readonly tipo: 'atomica';
      readonly cual: Atomica;
      readonly vector: RefDeVector;
      readonly posicion: Expresion;
      readonly argumentos: readonly Expresion[];
    };

/** Una sentencia que cambia una variable o un elemento, o que hace un atómico y olvida lo que devuelve. */
export type Simple =
  | {
      readonly tipo: 'asignar';
      readonly sitio: number;
      /** El operador de `x += …`, o `null` si es una asignación corriente. */
      readonly operador: OperadorBinario | null;
      readonly valor: Expresion;
      readonly lugar: Lugar;
    }
  | {
      readonly tipo: 'guardar';
      readonly vector: RefDeVector;
      readonly posicion: Expresion;
      readonly operador: OperadorBinario | null;
      readonly valor: Expresion;
      readonly lugar: Lugar;
    }
  | { readonly tipo: 'evaluar'; readonly expresion: Expresion; readonly lugar: Lugar };

export interface Condicion {
  readonly expresion: Expresion;
  readonly lugar: Lugar;
}

export type Sentencia =
  | Simple
  | {
      readonly tipo: 'si';
      readonly condicion: Condicion;
      readonly entonces: readonly Sentencia[];
      readonly sino: readonly Sentencia[];
    }
  | {
      readonly tipo: 'bucle';
      readonly inicio: readonly Simple[];
      /** Un `for (;;)` lleva un 1: solo acaba con `break` o `return`. */
      readonly condicion: Condicion;
      readonly paso: readonly Simple[];
      readonly cuerpo: readonly Sentencia[];
    }
  | { readonly tipo: 'romper'; readonly lugar: Lugar }
  | { readonly tipo: 'continuar'; readonly lugar: Lugar }
  | { readonly tipo: 'volver'; readonly lugar: Lugar }
  | { readonly tipo: 'barrera'; readonly lugar: Lugar };

export interface Parametro {
  readonly nombre: string;
  readonly clase: 'vector' | 'numero';
  /** Si el compilador tiene que leerlo de la memoria cada vez, porque otro hilo lo puede cambiar. */
  readonly volatil: boolean;
}

export interface Compartido {
  readonly nombre: string;
  readonly elementos: number;
}

export interface Kernel {
  readonly nombre: string;
  readonly parametros: readonly Parametro[];
  readonly compartidos: readonly Compartido[];
  /** El nombre de la variable de cada sitio del banco de registros. */
  readonly variables: readonly string[];
  readonly cuerpo: readonly Sentencia[];
}

/** Por qué un texto no es un kernel de los que entiende la mesa. */
export interface ErrorDeKernel {
  readonly linea: number;
  readonly mensaje: string;
}
