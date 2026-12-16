/**
 * Árbol de sintaxis abstracta (AST) del lenguaje L.
 *
 * Cada nodo lleva un `id` numérico único dentro del programa para que las fases posteriores
 * (resolutor, comprobador de tipos, compilador de bytecode y emisor LLVM) asocien datos sin mutar el árbol.
 */
import type { Tramo } from './posicion.ts';

export type TipoSintactico =
  | { readonly clase: 'nombre'; readonly nombre: string; readonly tramo: Tramo }
  | {
      readonly clase: 'funcion';
      readonly parametros: readonly TipoSintactico[];
      readonly retorno: TipoSintactico | null;
      readonly tramo: Tramo;
    };

export interface CampoDeclarado {
  readonly nombre: string;
  readonly tipo: TipoSintactico;
  readonly tramo: Tramo;
}

export interface Parametro {
  readonly nombre: string;
  readonly tipo: TipoSintactico;
  readonly tramo: Tramo;
}

export interface CampoInicializado {
  readonly nombre: string;
  readonly valor: Expresion;
  readonly tramo: Tramo;
}

export type OperadorBinario =
  'o' | 'y' | '==' | '!=' | '<' | '<=' | '>' | '>=' | '+' | '-' | '++' | '*' | '/' | '%';

export type OperadorUnario = '-' | 'no';

export interface ExpresionEntero {
  readonly clase: 'entero';
  readonly id: number;
  readonly valor: bigint;
  readonly tramo: Tramo;
}

export interface ExpresionReal {
  readonly clase: 'real';
  readonly id: number;
  readonly valor: number;
  readonly tramo: Tramo;
}

export interface ExpresionTexto {
  readonly clase: 'texto';
  readonly id: number;
  readonly valor: string;
  readonly tramo: Tramo;
}

export interface ExpresionBool {
  readonly clase: 'bool';
  readonly id: number;
  readonly valor: boolean;
  readonly tramo: Tramo;
}

export interface ExpresionIdentificador {
  readonly clase: 'identificador';
  readonly id: number;
  readonly nombre: string;
  readonly tramo: Tramo;
}

export interface ExpresionUnaria {
  readonly clase: 'unaria';
  readonly id: number;
  readonly operador: OperadorUnario;
  readonly tramoOperador: Tramo;
  readonly operando: Expresion;
  readonly tramo: Tramo;
}

export interface ExpresionBinaria {
  readonly clase: 'binaria';
  readonly id: number;
  readonly operador: OperadorBinario;
  readonly tramoOperador: Tramo;
  readonly izquierdo: Expresion;
  readonly derecho: Expresion;
  readonly tramo: Tramo;
}

export interface ExpresionLlamada {
  readonly clase: 'llamada';
  readonly id: number;
  readonly funcion: Expresion;
  readonly argumentos: readonly Expresion[];
  readonly tramo: Tramo;
}

export interface ExpresionCampo {
  readonly clase: 'campo';
  readonly id: number;
  readonly objeto: Expresion;
  readonly campo: string;
  readonly tramoCampo: Tramo;
  readonly tramo: Tramo;
}

export interface ExpresionEstructura {
  readonly clase: 'literal-estructura';
  readonly id: number;
  readonly nombre: string;
  readonly campos: readonly CampoInicializado[];
  readonly tramo: Tramo;
}

export interface ExpresionCon {
  readonly clase: 'con';
  readonly id: number;
  readonly base: Expresion;
  readonly campos: readonly CampoInicializado[];
  readonly tramo: Tramo;
}

export interface ExpresionFuncion {
  readonly clase: 'funcion-anonima';
  readonly id: number;
  readonly parametros: readonly Parametro[];
  readonly retorno: TipoSintactico | null;
  readonly cuerpo: Bloque;
  readonly tramo: Tramo;
}

export type Expresion =
  | ExpresionEntero
  | ExpresionReal
  | ExpresionTexto
  | ExpresionBool
  | ExpresionIdentificador
  | ExpresionUnaria
  | ExpresionBinaria
  | ExpresionLlamada
  | ExpresionCampo
  | ExpresionEstructura
  | ExpresionCon
  | ExpresionFuncion;

export interface SentenciaLigadura {
  readonly clase: 'ligadura';
  readonly id: number;
  readonly mutable: boolean;
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly tipo: TipoSintactico | null;
  readonly valor: Expresion;
  readonly tramo: Tramo;
}

export interface SentenciaAsignacion {
  readonly clase: 'asignacion';
  readonly id: number;
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly valor: Expresion;
  readonly tramo: Tramo;
}

export interface SentenciaSi {
  readonly clase: 'si';
  readonly id: number;
  readonly condicion: Expresion;
  readonly entonces: Bloque;
  readonly sino: SentenciaSi | Bloque | null;
  readonly tramo: Tramo;
}

export interface SentenciaPara {
  readonly clase: 'para';
  readonly id: number;
  readonly variable: string;
  readonly tramoVariable: Tramo;
  readonly desde: Expresion;
  readonly hasta: Expresion;
  readonly cuerpo: Bloque;
  readonly tramo: Tramo;
}

export interface SentenciaDevuelve {
  readonly clase: 'devuelve';
  readonly id: number;
  readonly valor: Expresion | null;
  readonly tramo: Tramo;
}

export interface SentenciaExpresion {
  readonly clase: 'expresion';
  readonly id: number;
  readonly expresion: Expresion;
  readonly tramo: Tramo;
}

export type Sentencia =
  | SentenciaLigadura
  | SentenciaAsignacion
  | SentenciaSi
  | SentenciaPara
  | SentenciaDevuelve
  | SentenciaExpresion;

export interface Bloque {
  readonly clase: 'bloque';
  readonly id: number;
  readonly sentencias: readonly Sentencia[];
  readonly tramo: Tramo;
}

export interface DeclaracionEstructura {
  readonly clase: 'estructura';
  readonly id: number;
  readonly nombre: string;
  readonly campos: readonly CampoDeclarado[];
  readonly tramo: Tramo;
}

export interface DeclaracionFuncion {
  readonly clase: 'funcion';
  readonly id: number;
  readonly nombre: string;
  readonly parametros: readonly Parametro[];
  readonly retorno: TipoSintactico | null;
  readonly cuerpo: Bloque;
  readonly tramo: Tramo;
}

export interface DeclaracionRegla {
  readonly clase: 'regla';
  readonly id: number;
  readonly nombre: string;
  readonly parametros: readonly Parametro[];
  readonly retorno: TipoSintactico | null;
  readonly cuerpo: Bloque;
  readonly tramo: Tramo;
}

export type Declaracion = DeclaracionEstructura | DeclaracionFuncion | DeclaracionRegla | SentenciaLigadura;

export interface Programa {
  readonly declaraciones: readonly Declaracion[];
  readonly tramo: Tramo;
}
