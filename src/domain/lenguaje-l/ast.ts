/**
 * El árbol de sintaxis abstracta de L.
 *
 * Cada nodo tiene un `id` único en el programa. Las etapas siguientes no tocan el árbol: apuntan lo que
 * averiguan de cada nodo en tablas que se consultan por ese número.
 */
import type { Posicion, Tramo } from './posicion.ts';

interface DatosDeNodo {
  readonly id: number;
  readonly tramo: Tramo;
}

export interface TipoConNombre extends DatosDeNodo {
  readonly clase: 'tipo-con-nombre';
  readonly nombre: string;
}
export interface TipoFuncion extends DatosDeNodo {
  readonly clase: 'tipo-funcion';
  readonly parametros: readonly TipoSintactico[];
  /** `null` si no devuelve nada. */
  readonly retorno: TipoSintactico | null;
}
export type TipoSintactico = TipoConNombre | TipoFuncion;

/** Un nombre con su tipo: un parámetro, o un campo en la declaración de una estructura. */
export interface NombreConTipo extends DatosDeNodo {
  readonly clase: 'parametro' | 'campo-declarado';
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly tipo: TipoSintactico;
}

/** `x: 1.0` dentro de `P { x: 1.0 }` o de `p con { x: 1.0 }`. */
export interface Inicializador extends DatosDeNodo {
  readonly clase: 'inicializador';
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly valor: Expresion;
}

export type OperadorAritmetico = '+' | '-' | '*' | '/' | '%';
export type OperadorDeOrden = '<' | '<=' | '>' | '>=';
export type OperadorDeIgualdad = '==' | '!=';
export type OperadorLogico = 'y' | 'o';
export type OperadorBinario =
  OperadorAritmetico | OperadorDeOrden | OperadorDeIgualdad | OperadorLogico | '++';
export type OperadorUnario = '-' | 'no';

export interface ExpresionEntero extends DatosDeNodo {
  readonly clase: 'entero';
  readonly valor: bigint;
}
export interface ExpresionReal extends DatosDeNodo {
  readonly clase: 'real';
  readonly valor: number;
}
export interface ExpresionTexto extends DatosDeNodo {
  readonly clase: 'texto';
  readonly valor: string;
}
export interface ExpresionBool extends DatosDeNodo {
  readonly clase: 'bool';
  readonly valor: boolean;
}
export interface ExpresionIdentificador extends DatosDeNodo {
  readonly clase: 'identificador';
  readonly nombre: string;
}
export interface ExpresionUnaria extends DatosDeNodo {
  readonly clase: 'unaria';
  readonly operador: OperadorUnario;
  readonly tramoOperador: Tramo;
  readonly operando: Expresion;
}
export interface ExpresionBinaria extends DatosDeNodo {
  readonly clase: 'binaria';
  readonly operador: OperadorBinario;
  readonly tramoOperador: Tramo;
  readonly izquierdo: Expresion;
  readonly derecho: Expresion;
}
export interface ExpresionLlamada extends DatosDeNodo {
  readonly clase: 'llamada';
  readonly funcion: Expresion;
  readonly argumentos: readonly Expresion[];
  /** El sitio que se da si la llamada falla. Los paréntesis que la rodean no lo mueven. */
  readonly sitio: Posicion;
}
export interface ExpresionCampo extends DatosDeNodo {
  readonly clase: 'campo';
  readonly objeto: Expresion;
  readonly campo: string;
  readonly tramoCampo: Tramo;
}
export interface ExpresionEstructura extends DatosDeNodo {
  readonly clase: 'literal-estructura';
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly campos: readonly Inicializador[];
}
export interface ExpresionCon extends DatosDeNodo {
  readonly clase: 'con';
  readonly base: Expresion;
  readonly campos: readonly Inicializador[];
}
export interface ExpresionFuncion extends DatosDeNodo {
  readonly clase: 'funcion-anonima';
  readonly parametros: readonly NombreConTipo[];
  readonly retorno: TipoSintactico | null;
  readonly cuerpo: Bloque;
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

export interface SentenciaLigadura extends DatosDeNodo {
  readonly clase: 'ligadura';
  /** `var` si es cierto; `sea` si no. */
  readonly mutable: boolean;
  readonly tramoPalabra: Tramo;
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly tipo: TipoSintactico | null;
  readonly valor: Expresion;
}
export interface SentenciaAsignacion extends DatosDeNodo {
  readonly clase: 'asignacion';
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly valor: Expresion;
}
export interface SentenciaSi extends DatosDeNodo {
  readonly clase: 'si';
  readonly condicion: Expresion;
  readonly entonces: Bloque;
  readonly sino: SentenciaSi | Bloque | null;
}
export interface SentenciaPara extends DatosDeNodo {
  readonly clase: 'para';
  readonly variable: string;
  readonly tramoVariable: Tramo;
  readonly desde: Expresion;
  readonly hasta: Expresion;
  readonly cuerpo: Bloque;
}
export interface SentenciaDevuelve extends DatosDeNodo {
  readonly clase: 'devuelve';
  readonly valor: Expresion | null;
}
export interface SentenciaExpresion extends DatosDeNodo {
  readonly clase: 'expresion';
  readonly expresion: Expresion;
}
export type Sentencia =
  | SentenciaLigadura
  | SentenciaAsignacion
  | SentenciaSi
  | SentenciaPara
  | SentenciaDevuelve
  | SentenciaExpresion;

export interface Bloque extends DatosDeNodo {
  readonly clase: 'bloque';
  readonly sentencias: readonly Sentencia[];
}

export interface DeclaracionEstructura extends DatosDeNodo {
  readonly clase: 'estructura';
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly campos: readonly NombreConTipo[];
}
interface DatosDeFuncion extends DatosDeNodo {
  readonly nombre: string;
  readonly tramoNombre: Tramo;
  readonly parametros: readonly NombreConTipo[];
  readonly retorno: TipoSintactico | null;
  readonly cuerpo: Bloque;
}
export interface DeclaracionFuncion extends DatosDeFuncion {
  readonly clase: 'funcion';
}
export interface DeclaracionRegla extends DatosDeFuncion {
  readonly clase: 'regla';
}
/** Todo lo que tiene parámetros y cuerpo. */
export type FuncionConCuerpo = DeclaracionFuncion | DeclaracionRegla | ExpresionFuncion;
export type Declaracion = DeclaracionEstructura | DeclaracionFuncion | DeclaracionRegla | SentenciaLigadura;

export interface Programa extends DatosDeNodo {
  readonly clase: 'programa';
  readonly declaraciones: readonly Declaracion[];
}

export type Nodo =
  Programa | Declaracion | Sentencia | Bloque | Expresion | TipoSintactico | NombreConTipo | Inicializador;
export type ClaseDeNodo = Nodo['clase'];

/** El papel que hace un nodo dentro del que lo contiene: «izquierdo», «condición», «cuerpo». */
export interface Hijo {
  readonly papel: string;
  readonly nodo: Nodo;
}

const hijo = (papel: string, nodo: Nodo): Hijo => ({ papel, nodo });
const quiza = (papel: string, nodo: Nodo | null): readonly Hijo[] =>
  nodo === null ? [] : [hijo(papel, nodo)];
const varios = (papel: string, nodos: readonly Nodo[]): readonly Hijo[] =>
  nodos.map((nodo, lugar) => hijo(nodos.length === 1 ? papel : `${papel} ${lugar + 1}`, nodo));

/** Lo que cuelga de un nodo, en el orden en que está escrito. */
export function hijosDe(nodo: Nodo): readonly Hijo[] {
  switch (nodo.clase) {
    case 'programa':
      return varios('declaración', nodo.declaraciones);
    case 'estructura':
      return varios('campo', nodo.campos);
    case 'funcion':
    case 'regla':
    case 'funcion-anonima':
      return [
        ...varios('parámetro', nodo.parametros),
        ...quiza('resultado', nodo.retorno),
        hijo('cuerpo', nodo.cuerpo),
      ];
    case 'bloque':
      return varios('sentencia', nodo.sentencias);
    case 'ligadura':
      return [...quiza('tipo', nodo.tipo), hijo('valor', nodo.valor)];
    case 'asignacion':
    case 'inicializador':
      return [hijo('valor', nodo.valor)];
    case 'si':
      return [
        hijo('condición', nodo.condicion),
        hijo('si se cumple', nodo.entonces),
        ...quiza('si no', nodo.sino),
      ];
    case 'para':
      return [hijo('desde', nodo.desde), hijo('hasta', nodo.hasta), hijo('cuerpo', nodo.cuerpo)];
    case 'devuelve':
      return quiza('valor', nodo.valor);
    case 'expresion':
      return [hijo('expresión', nodo.expresion)];
    case 'unaria':
      return [hijo('operando', nodo.operando)];
    case 'binaria':
      return [hijo('izquierdo', nodo.izquierdo), hijo('derecho', nodo.derecho)];
    case 'llamada':
      return [hijo('función', nodo.funcion), ...varios('argumento', nodo.argumentos)];
    case 'campo':
      return [hijo('estructura', nodo.objeto)];
    case 'literal-estructura':
      return varios('campo', nodo.campos);
    case 'con':
      return [hijo('original', nodo.base), ...varios('cambio', nodo.campos)];
    case 'parametro':
    case 'campo-declarado':
      return [hijo('tipo', nodo.tipo)];
    case 'tipo-funcion':
      return [...varios('parámetro', nodo.parametros), ...quiza('resultado', nodo.retorno)];
    case 'entero':
    case 'real':
    case 'texto':
    case 'bool':
    case 'identificador':
    case 'tipo-con-nombre':
      return [];
  }
}
