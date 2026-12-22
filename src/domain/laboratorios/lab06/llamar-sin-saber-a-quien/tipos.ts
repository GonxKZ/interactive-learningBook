/**
 * Los datos de la mesa: qué se elige antes de empezar, cómo es la memoria de cada lenguaje y qué
 * instrucciones la recorren.
 *
 * Cada franja es una máquina pequeña. Su memoria está hecha de palabras con sus bytes, colocadas con
 * las reglas de `comun/`, y su programa es la lista de instrucciones que sacan los compiladores. El
 * motor no sabe de antemano a qué función va a llegar una llamada: lee, salta y la encuentra.
 */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Figura, TipoDeFigura } from '../comun/figuras.ts';

export type Lenguaje = 'c' | 'cpp' | 'java' | 'rust';

/** Cómo se escribe la llamada en cada lenguaje. La última de cada uno es la que no pregunta nada. */
export type Modo =
  | { readonly lenguaje: 'c'; readonly llamada: 'funcion-en-el-objeto' | 'tabla' | 'directa' }
  | { readonly lenguaje: 'cpp'; readonly llamada: 'virtual' | 'final' | 'plantilla' }
  | { readonly lenguaje: 'cpp'; readonly llamada: 'function' }
  | { readonly lenguaje: 'java'; readonly llamada: 'virtual' | 'final' }
  | { readonly lenguaje: 'rust'; readonly llamada: 'dyn' | 'generico' };

/**
 * De qué se compone una figura. Con dos familias, cada figura es además un `Nombrado`, que lleva un
 * `id` y una función `codigo`; el orden es el que se escribe en la declaración.
 */
export type Familia = 'forma' | 'forma-y-nombrado' | 'nombrado-y-forma';

/** Las funciones que puede tener una `Forma`. La llamada va siempre a la primera. */
export const OPERACIONES = ['area', 'perimetro', 'nombre', 'dibujar'] as const;
export type Operacion = (typeof OPERACIONES)[number];

export interface Configuracion {
  readonly franjas: readonly [Modo, ...Modo[]];
  readonly figuras: readonly Figura[];
  /** Cuántas de `OPERACIONES` tiene cada figura, de una a cuatro. */
  readonly operaciones: number;
  readonly familia: Familia;
  /**
   * Con dos familias en C++, si la tabla de la segunda base lleva a un trozo de código que corrige
   * `this`. Quitarlo es un error que ningún compilador comete; aquí se puede ver qué evita.
   */
  readonly ajuste: boolean;
}

/** Qué guarda una palabra de memoria. */
export type Papel =
  | 'elemento'
  | 'tabla-del-elemento'
  | 'trozo'
  | 'sobrante'
  | 'puntero-a-tabla'
  | 'funcion'
  | 'marca'
  | 'clase'
  | 'longitud'
  | 'campo'
  | 'relleno'
  | 'cima'
  | 'tipo'
  | 'destructor'
  | 'destructor-con-borrado'
  | 'heredado'
  | 'metodo'
  | 'largo'
  | 'interfaz'
  | 'desde'
  | 'fin'
  | 'interfaz-que-declara'
  | 'interfaz-de-la-llamada'
  | 'destruir'
  | 'tamano'
  | 'alineacion'
  | 'entrada'
  | 'gestor'
  | 'llamar'
  | 'fuera';

export type Formato = 'direccion' | 'entero' | 'real';

export interface Palabra {
  readonly id: IdPieza;
  readonly bloque: IdPieza;
  readonly nombre: string;
  readonly papel: Papel;
  readonly direccion: number;
  /** En el orden en que están en la memoria. */
  readonly octetos: readonly number[];
  readonly formato: Formato;
  readonly apunta: IdPieza | null;
}

export type PapelDeBloque =
  'lista' | 'caja' | 'objeto' | 'base' | 'tabla' | 'clase' | 'descripcion' | 'metodo' | 'busqueda' | 'resto';

export interface Bloque {
  readonly id: IdPieza;
  /** La franja o el bloque que lo contiene. */
  readonly padre: IdPieza;
  readonly nombre: string;
  readonly papel: PapelDeBloque;
  readonly direccion: number;
  readonly tamano: number;
  /** De qué figura es, si es de alguna. */
  readonly figura: TipoDeFigura | null;
}

/** Una lectura de memoria: `registro = [base + indice·8 + sumando + mas] · escala + suma`. */
export interface Lectura {
  /** Nulo si solo se compara con cero y no se guarda. */
  readonly registro: string | null;
  /** Un registro, o `elemento`: la dirección del elemento de la lista por el que va el bucle. */
  readonly base: string;
  readonly indice?: string;
  readonly sumando?: string;
  readonly mas: number;
  readonly octetos: 4 | 8;
  /** Las referencias comprimidas de Java se multiplican por ocho; los punteros a clase se suman a una base. */
  readonly escala?: number;
  readonly suma?: number;
}

/**
 * Donde queda la dirección que lee un `call [rax]` hasta que se salta a ella. En la máquina no es un
 * registro: es la misma instrucción la que lee y salta.
 */
export const DESTINO = 'destino';

/** Qué se averigua al leer: con esto se elige cómo contarlo. */
export type Idea =
  | 'elemento'
  | 'elemento-comprimido'
  | 'elemento-doble'
  | 'tabla'
  | 'clase'
  | 'clase-e-interfaz'
  | 'funcion'
  | 'funcion-del-objeto'
  | 'metodo'
  | 'entrada'
  | 'largo'
  | 'pareja'
  | 'metodo-de-interfaz'
  | 'invocador'
  | 'fuera';

/** Lo que cabe en un paso. Las lecturas de una misma orden no dependen unas de otras. */
export type Orden =
  | {
      readonly tipo: 'leer';
      readonly idea: Idea;
      readonly lecturas: readonly Lectura[];
      /** Registros que reciben un valor sin leer la memoria. */
      readonly valores?: Readonly<Record<string, number>>;
      /** Registros que reciben lo que hay en otro, o la dirección del `elemento`. */
      readonly copias?: Readonly<Record<string, string>>;
      readonly instrucciones: readonly string[];
    }
  | {
      readonly tipo: 'saltar';
      /** La función a la que va si el código la lleva escrita. Sin ella, va a la que se ha leído en `DESTINO`. */
      readonly a?: number;
      readonly valores?: Readonly<Record<string, number>>;
      readonly instrucciones: readonly string[];
    }
  | {
      readonly tipo: 'restar';
      readonly registro: string;
      readonly cuanto: number;
      /** Dirección de la función a la que sigue. */
      readonly sigue: number;
      readonly instrucciones: readonly string[];
    }
  | {
      readonly tipo: 'calcular';
      readonly figura: TipoDeFigura;
      /** El registro con la dirección que ha recibido la función, y dónde espera cada campo. */
      readonly base: string;
      readonly campos: readonly { readonly nombre: string; readonly mas: number }[];
      readonly instrucciones: readonly string[];
    };

export interface Funcion {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly papel: 'bucle' | 'funcion' | 'ajuste' | 'reparto';
  readonly direccion: number;
  readonly figura: TipoDeFigura | null;
  readonly ordenes: readonly Orden[];
}

/** Una figura vista por el bucle: en qué dirección está su elemento y qué bucle la recorre. */
export interface Visita {
  readonly objeto: IdPieza;
  readonly figura: Figura;
  readonly elemento: number;
  readonly bucle: IdPieza;
  /** Donde empieza el objeto entero, aunque la lista apunte a una de sus partes. */
  readonly principio: number;
}

export interface Mundo {
  readonly bloques: readonly Bloque[];
  readonly palabras: readonly Palabra[];
  readonly funciones: readonly Funcion[];
  readonly visitas: readonly Visita[];
  /** Nulo si los objetos van dentro de la lista: entonces cada elemento es un objeto. */
  readonly bytesPorElemento: number | null;
}
