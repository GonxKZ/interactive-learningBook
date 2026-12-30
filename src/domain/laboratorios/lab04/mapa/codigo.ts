/** El archivo de C de la mesa `mapa`: qué se declara, dónde está escrito y cómo se escribe. */
import { escalar } from '../comun/tipos.ts';

/**
 * `texto` es un `const char *`; con valor, apunta a una cadena literal. `puntero` es un `char *`; con
 * valor, lo que le ha dado `malloc`.
 */
export type TipoDeObjeto = 'char' | 'short' | 'int' | 'long' | 'double' | 'texto' | 'puntero';

export interface Objeto {
  /** Único en todo el archivo. */
  readonly nombre: string;
  /** Fuera de toda función, o el nombre de la función en la que está. */
  readonly donde: string;
  /** Es un parámetro de su función. */
  readonly parametro?: boolean;
  readonly tipo: TipoDeObjeto;
  /** Número de elementos, si es un array. */
  readonly cuantos?: number;
  readonly constante?: boolean;
  /** `static`, `_Thread_local`, o nada. Dentro de una función, el segundo lleva además `static`. */
  readonly almacen?: 'static' | 'hilo';
  readonly valor: 'ninguno' | 'cero' | 'otro';
}

export interface Funcion {
  readonly nombre: string;
  /** Las funciones del archivo a las que llama. */
  readonly llama: readonly string[];
}

export interface Archivo {
  readonly objetos: readonly Objeto[];
  /** En el orden en que están escritas: cada una, detrás de todas a las que llama. */
  readonly funciones: readonly Funcion[];
}

/** Donde está lo que se declara fuera de toda función. */
export const FUERA = 'archivo';
/** Lo más largo que puede ser un array de esta mesa: un mebi de elementos. */
export const MAYOR_ARRAY = 2 ** 20;
/** Lo que pide cada `malloc` de esta mesa. */
export const PEDIDO = 64;
/** Lo que dicen los literales de esta mesa, con su cero al final. */
export const LITERAL = 'hola';

const PUNTERO = { bytes: 8, alineacion: 8 } as const;

export const elementoDe = (tipo: TipoDeObjeto): { readonly bytes: number; readonly alineacion: number } =>
  escalar(tipo) ?? PUNTERO;

export const bytesDe = ({ tipo, cuantos = 1 }: Pick<Objeto, 'tipo' | 'cuantos'>): number =>
  elementoDe(tipo).bytes * cuantos;

/** Vive en la pila, y solo mientras se ejecuta su función. */
export const esAutomatico = ({ donde, almacen }: Pick<Objeto, 'donde' | 'almacen'>): boolean =>
  donde !== FUERA && almacen === undefined;

function escribirValor({ tipo, cuantos, valor }: Objeto): string {
  if (valor === 'ninguno') return '';
  if (cuantos !== undefined) return valor === 'cero' ? ' = {0}' : ' = {1}';
  if (tipo === 'puntero') return valor === 'cero' ? ' = NULL' : ` = malloc(${PEDIDO})`;
  if (tipo === 'texto') return valor === 'cero' ? ' = NULL' : ` = "${LITERAL}"`;
  return valor === 'cero' ? ' = 0' : ' = 1';
}

function escribirAlmacen({ donde, almacen }: Objeto): string {
  if (almacen === undefined) return '';
  if (almacen === 'static') return 'static ';
  return donde === FUERA ? '_Thread_local ' : 'static _Thread_local ';
}

/** La declaración, sin sangría ni punto y coma: así sirve también para los parámetros. */
export function escribirObjeto(objeto: Objeto): string {
  const { nombre, tipo, cuantos, constante = false } = objeto;
  const largo = cuantos === undefined ? '' : `[${cuantos}]`;
  const apuntado = tipo === 'texto' ? 'const char *' : 'char *';
  const que =
    tipo === 'texto' || tipo === 'puntero'
      ? `${apuntado}${constante ? 'const ' : ''}${nombre}`
      : `${constante ? 'const ' : ''}${tipo} ${nombre}`;
  return `${escribirAlmacen(objeto)}${que}${largo}${objeto.parametro === true ? '' : escribirValor(objeto)}`;
}

/** Los objetos de una función o del archivo, en orden: primero los parámetros. */
export const objetosDe = (
  { objetos }: Pick<Archivo, 'objetos'>,
  donde: string,
): { readonly parametros: readonly Objeto[]; readonly locales: readonly Objeto[] } => {
  const suyos = objetos.filter((uno) => uno.donde === donde);
  return {
    parametros: suyos.filter(({ parametro }) => parametro === true),
    locales: suyos.filter(({ parametro }) => parametro !== true),
  };
};

export const cabeceraDe = (archivo: Archivo, funcion: string): string => {
  const { parametros } = objetosDe(archivo, funcion);
  const lista = parametros.length === 0 ? 'void' : parametros.map(escribirObjeto).join(', ');
  return `${funcion === 'main' ? 'int' : 'void'} ${funcion}(${lista})`;
};

/** ¿Es una declaración de C que se puede compilar? Si no, por qué. */
export function porQueNoCompila(objeto: Objeto): string | null {
  const { nombre, donde, parametro = false, almacen, cuantos, tipo, valor } = objeto;
  if (parametro) {
    if (donde === FUERA) return `\`${nombre}\` no puede ser un parámetro fuera de una función`;
    if (donde === 'main') return '`main` solo puede recibir los argumentos con los que se lanza el programa';
    if (almacen !== undefined) return 'Un parámetro no puede ser `static` ni `_Thread_local`';
    if (cuantos !== undefined) return 'Un parámetro no puede ser un array: C lo convierte en un puntero';
    if (valor !== 'ninguno') return 'En C, un parámetro no lleva valor inicial: se lo da quien llama';
  }
  const esPuntero = tipo === 'texto' || tipo === 'puntero';
  if (cuantos !== undefined && esPuntero) return 'En esta mesa no hay arrays de punteros';
  if (tipo === 'puntero' && valor === 'otro' && !esAutomatico(objeto)) {
    return `\`${nombre}\` tiene su sitio desde antes de que empiece el programa, y su valor inicial se tiene que saber al compilar. Lo que da \`malloc\` no se sabe hasta que se ejecuta`;
  }
  return cuantos === undefined || (Number.isInteger(cuantos) && cuantos >= 1 && cuantos <= MAYOR_ARRAY)
    ? null
    : 'Un array de esta mesa tiene de 1 elemento a un mebi de ellos';
}
