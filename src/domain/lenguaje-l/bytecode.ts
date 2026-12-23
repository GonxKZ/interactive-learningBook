/**
 * El código de la máquina virtual de L: qué instrucciones hay, cómo se escriben en bytes y cómo se vuelven a
 * leer.
 *
 * Una instrucción es un byte que dice cuál es, seguido de sus operandos. Los de 16 bits van con el byte menor
 * delante. Las que hacen cuentas llevan el tipo en el nombre, como `iadd` y `dadd` en la JVM, porque el
 * comprobador ya sabe de qué tipo es cada operando.
 */
import type { Sitio } from './fallos.ts';
import type { NativaElegida } from './tipos.ts';
import { en } from './tablas.ts';
import { mostrarValor } from './valores.ts';

/** Lo que significa el número que acompaña a una instrucción. */
export type ClaseDeOperando =
  | 'constante'
  | 'ranura'
  | 'global'
  | 'captura'
  | 'estructura'
  | 'campo'
  | 'salto'
  | 'vuelta'
  | 'argumentos'
  | 'nativa';

const BYTES_DE_OPERANDO: Readonly<Record<ClaseDeOperando, 1 | 2>> = {
  constante: 2,
  ranura: 2,
  global: 2,
  captura: 2,
  estructura: 2,
  campo: 2,
  salto: 2,
  vuelta: 2,
  argumentos: 1,
  nativa: 1,
};

/** El lugar de cada una es su número en el código. */
export const INSTRUCCIONES = [
  ['CONST', ['constante']],
  ['CIERTO', []],
  ['FALSO', []],
  ['NADA', []],
  ['LOCAL_CARGA', ['ranura']],
  ['LOCAL_GUARDA', ['ranura']],
  ['GLOBAL_CARGA', ['global']],
  ['CAPTURA_CARGA', ['captura']],
  ['CAPTURA_GUARDA', ['captura']],
  ['CIERRA_CAPTURA', []],
  ['SUMA_E', []],
  ['RESTA_E', []],
  ['MUL_E', []],
  ['DIV_E', []],
  ['MOD_E', []],
  ['NEG_E', []],
  ['SUMA_N', []],
  ['RESTA_N', []],
  ['MUL_N', []],
  ['DIV_N', []],
  ['MOD_N', []],
  ['NEG_N', []],
  ['UNE', []],
  ['IGUAL_E', []],
  ['MENOR_E', []],
  ['MENOR_IG_E', []],
  ['MAYOR_E', []],
  ['MAYOR_IG_E', []],
  ['IGUAL_N', []],
  ['MENOR_N', []],
  ['MENOR_IG_N', []],
  ['MAYOR_N', []],
  ['MAYOR_IG_N', []],
  ['IGUAL_B', []],
  ['IGUAL_T', []],
  ['NO', []],
  ['SALTA', ['salto']],
  ['SALTA_SI_FALSO', ['salto']],
  ['SALTA_SI_FALSO_QUEDA', ['salto']],
  ['SALTA_SI_CIERTO_QUEDA', ['salto']],
  ['VUELTA', ['vuelta']],
  ['GASTA', []],
  ['NUEVO', ['estructura']],
  ['COPIA', []],
  ['FIJA', ['campo']],
  ['CAMPO', ['campo']],
  ['CLAUSURA', ['constante']],
  ['LLAMA', ['argumentos']],
  ['NATIVA', ['nativa', 'argumentos']],
  ['DEVUELVE', []],
  ['SACA', []],
] as const satisfies readonly (readonly [string, readonly ClaseDeOperando[]])[];

export type NombreDeInstruccion = (typeof INSTRUCCIONES)[number][0];

const NUMEROS: ReadonlyMap<NombreDeInstruccion, number> = new Map(
  INSTRUCCIONES.map(([nombre], numero) => [nombre, numero]),
);

/** Lo que se guarda aparte del código porque no cabe en una instrucción. */
export type Constante =
  bigint | number | string | { readonly clase: 'funcion'; readonly funcion: number; readonly nombre: string };

/** De qué parte del programa sale una instrucción. */
export interface Origen {
  readonly nodo: number;
  /** Donde se sitúa el error si falla. */
  readonly sitio: Sitio;
}

/** En qué parte del código ocupa una variable su sitio de la pila. */
export interface VariableDeCodigo {
  readonly nombre: string;
  /** Un `para` lleva por su cuenta por dónde va y dónde acaba, y el programa no ve ninguna de las dos. */
  readonly oculta: boolean;
  readonly ranura: number;
  readonly desde: number;
  /** Sin incluirlo. */
  readonly hasta: number;
}

export interface FuncionCompilada {
  /** El nodo de la función, o el de la declaración cuyo valor calcula. */
  readonly numero: number;
  readonly nombre: string;
  readonly parametros: number;
  readonly capturas: number;
  readonly niveles: number;
  readonly codigo: Uint8Array;
  readonly constantes: readonly Constante[];
  /** Por el lugar en el que empieza cada instrucción. */
  readonly origenes: ReadonlyMap<number, Origen>;
  /** Solo hace falta para enseñarlas: el código las usa por su ranura. */
  readonly variables: readonly VariableDeCodigo[];
}

export interface EstructuraCompilada {
  readonly nombre: string;
  readonly campos: readonly string[];
}

export interface Modulo {
  readonly funciones: ReadonlyMap<number, FuncionCompilada>;
  /** Por su número de tipo. */
  readonly estructuras: readonly EstructuraCompilada[];
}

/** Las nativas por el número con el que se llaman desde el código. */
export const NATIVAS_POR_NUMERO = [
  'escribe',
  'raiz',
  'suelo',
  'num',
  'ent',
  'texto_e',
  'texto_n',
  'texto_b',
  'texto_t',
  'abs_e',
  'abs_n',
  'min_e',
  'min_n',
  'max_e',
  'max_n',
] as const satisfies readonly NativaElegida[];

// Escribir

/** Un trozo de código que se va escribiendo. */
export class Codigo {
  readonly bytes: number[] = [];
  readonly origenes = new Map<number, Origen>();

  /** Añade una instrucción y devuelve dónde empieza. */
  escribir(nombre: NombreDeInstruccion, origen: Origen, ...operandos: readonly number[]): number {
    const numero = NUMEROS.get(nombre) ?? 0;
    const donde = this.bytes.push(numero) - 1;
    this.origenes.set(donde, origen);
    const clases: readonly ClaseDeOperando[] = en(INSTRUCCIONES, numero)[1];
    clases.forEach((clase, lugar) => {
      if (BYTES_DE_OPERANDO[clase] === 1) this.byte(en(operandos, lugar));
      else this.dosBytes(en(operandos, lugar));
    });
    return donde;
  }

  /** Lo que sigue a `CLAUSURA` por cada variable que se lleva: si es de esta función, y en qué lugar está. */
  escribirCaptura(esLocal: boolean, indice: number): void {
    this.byte(esLocal ? 1 : 0);
    this.dosBytes(indice);
  }

  /** Hace que el salto que empieza en `donde` llegue hasta aquí. Al escribirlo aún no se sabía cuánto hay. */
  hastaAqui(donde: number): void {
    const distancia = cabe(this.bytes.length - (donde + 3), 0xffff);
    this.bytes[donde + 1] = distancia & 0xff;
    this.bytes[donde + 2] = distancia >> 8;
  }

  private byte(valor: number): void {
    this.bytes.push(cabe(valor, 0xff));
  }

  private dosBytes(valor: number): void {
    const entero = cabe(valor, 0xffff);
    this.bytes.push(entero & 0xff, entero >> 8);
  }
}

/** El tamaño máximo de un programa de L asegura que todo cabe. */
function cabe(valor: number, maximo: number): number {
  if (valor < 0 || valor > maximo)
    throw new RangeError(`${valor} no cabe en el operando de una instrucción.`);
  return valor;
}

// Leer

/** Un número de dos bytes con el menor delante. */
export const leerDosBytes = (codigo: Uint8Array, donde: number): number =>
  (codigo[donde] ?? 0) | ((codigo[donde + 1] ?? 0) << 8);

export interface CapturaLeida {
  readonly esLocal: boolean;
  readonly indice: number;
}

export function leerCapturas(codigo: Uint8Array, desde: number, cuantas: number): readonly CapturaLeida[] {
  return Array.from({ length: cuantas }, (_, lugar) => ({
    esLocal: codigo[desde + 3 * lugar] === 1,
    indice: leerDosBytes(codigo, desde + 3 * lugar + 1),
  }));
}

export interface InstruccionLeida {
  readonly donde: number;
  readonly nombre: NombreDeInstruccion;
  readonly operandos: readonly { readonly clase: ClaseDeOperando; readonly valor: number }[];
  /** Solo en `CLAUSURA`. */
  readonly capturas: readonly CapturaLeida[];
  /** Dónde empieza la siguiente. */
  readonly fin: number;
}

/** Lee la instrucción que empieza en `donde`. */
export function leerInstruccion(
  { funciones }: Pick<Modulo, 'funciones'>,
  { codigo, constantes }: FuncionCompilada,
  donde: number,
): InstruccionLeida {
  const [nombre, clases]: readonly [NombreDeInstruccion, readonly ClaseDeOperando[]] = en(
    INSTRUCCIONES,
    codigo[donde] ?? -1,
  );
  let fin = donde + 1;
  const operandos = clases.map((clase) => {
    const bytes = BYTES_DE_OPERANDO[clase];
    const valor = bytes === 1 ? (codigo[fin] ?? 0) : leerDosBytes(codigo, fin);
    fin += bytes;
    return { clase, valor };
  });
  const constante = nombre === 'CLAUSURA' ? constantes[operandos[0]?.valor ?? -1] : undefined;
  const cuantas = typeof constante === 'object' ? (funciones.get(constante.funcion)?.capturas ?? 0) : 0;
  return { donde, nombre, operandos, capturas: leerCapturas(codigo, fin, cuantas), fin: fin + 3 * cuantas };
}

/** Una función entera, instrucción a instrucción. */
export function desensamblar(modulo: Modulo, funcion: FuncionCompilada): readonly InstruccionLeida[] {
  const leidas: InstruccionLeida[] = [];
  for (let donde = 0; donde < funcion.codigo.length;) {
    const leida = leerInstruccion(modulo, funcion, donde);
    leidas.push(leida);
    donde = leida.fin;
  }
  return leidas;
}

const escribirConstante = (constante: Constante): string =>
  typeof constante === 'object'
    ? `fn${constante.nombre === '' ? '' : ` ${constante.nombre}`}`
    : mostrarValor(constante);

/** Lo que significa un operando: la constante, a dónde salta, cómo se llama el campo. */
export function glosar(
  { estructuras }: Modulo,
  { constantes }: FuncionCompilada,
  { fin }: InstruccionLeida,
  { clase, valor }: InstruccionLeida['operandos'][number],
): string | null {
  switch (clase) {
    case 'constante':
      return escribirConstante(en(constantes, valor));
    case 'estructura':
      return en(estructuras, valor).nombre;
    case 'salto':
      return `a ${fin + valor}`;
    case 'vuelta':
      return `a ${fin - valor}`;
    case 'nativa':
      return en(NATIVAS_POR_NUMERO, valor);
    case 'ranura':
    case 'global':
    case 'captura':
    case 'campo':
    case 'argumentos':
      return null;
  }
}

/** El código de una función en texto, como lo enseñaría `javap -c`. */
export function escribirCodigo(modulo: Modulo, funcion: FuncionCompilada): string {
  const lineas = desensamblar(modulo, funcion).map((leida) => {
    const { donde, nombre, operandos, capturas } = leida;
    const { linea } = funcion.origenes.get(donde)?.sitio ?? { linea: 0 };
    const numeros = operandos.map(({ valor }) => String(valor)).join(' ');
    const glosas = [
      ...operandos.map((operando) => glosar(modulo, funcion, leida, operando)).filter((g) => g !== null),
      ...capturas.map(({ esLocal, indice }) => `${esLocal ? 'local' : 'captura'} ${indice}`),
    ];
    const comentario = glosas.length === 0 ? '' : `  # ${glosas.join(', ')}`;
    return `${String(donde).padStart(5)}  ${String(linea).padStart(4)}  ${`${nombre} ${numeros}`.trimEnd()}${comentario}`;
  });
  return [`${funcion.nombre === '' ? 'fn' : funcion.nombre}:`, ...lineas].join('\n');
}

/** Todas las funciones de un módulo, en el orden en que se han compilado. */
export const escribirModulo = (modulo: Modulo): string =>
  Array.from(modulo.funciones.values(), (funcion) => escribirCodigo(modulo, funcion)).join('\n\n');
