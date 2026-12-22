/**
 * Una fila de números de la que se piden sumas de elementos seguidos, guardada de cinco maneras:
 *
 * - `array`: los números, uno detrás de otro. La suma se hace cada vez.
 * - `prefijos`: en la casilla k, lo que suman los k primeros.
 * - `fenwick`: en la casilla k, lo que suman los últimos que diga su uno más bajo en binario.
 * - `segmentos`: un árbol en un array, sin punteros. Encima de cada dos casillas, lo que suman las dos.
 * - `notas`: el mismo árbol, con una nota en cada casilla para dejar trabajo sin hacer.
 *
 * Los elementos se numeran desde el 1, como en los artículos de Fenwick, para que el número del elemento y el
 * de la casilla vayan a la par. Cada número ocupa 8 bytes y todo empieza en una línea de caché.
 */
import { escribirMemoria, leerMemoria } from '../comun/grabadora.ts';
import type { ConMemoria, Grabadora } from '../comun/grabadora.ts';
import { enteroEntre, potenciaDeDos, rango } from '../comun/numeros.ts';

export const ESTRATEGIAS = ['array', 'prefijos', 'fenwick', 'segmentos', 'notas'] as const;
export type Estrategia = (typeof ESTRATEGIAS)[number];

export interface Forma {
  readonly estrategia: Estrategia;
  /** Los elementos que hay al empezar. Se completan con ceros hasta una potencia de dos. */
  readonly inicial: readonly number[];
}

export interface Operacion {
  readonly tipo: 'preguntar' | 'anadir';
  /** El primer elemento y el último, los dos incluidos. */
  readonly desde: number;
  readonly hasta: number;
  /** Lo que se añade a cada uno. Una pregunta no lo mira. */
  readonly cuanto: number;
}

/** Elementos o casillas seguidos, con los dos extremos incluidos. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que el programa lleva en registros. */
export interface Cabecera {
  /** Lo que lleva sumado la pregunta. `null` si la operación no suma nada. */
  readonly lleva: number | null;
  /** Las casillas a las que va a ir: una en el de Fenwick; dos en el de segmentos, un extremo cada una. */
  readonly va: readonly number[];
}

export interface EstadoDeIntervalos extends ConMemoria<Cabecera> {
  readonly forma: Forma;
}

export type GrabadoraDeIntervalos<Hecho> = Grabadora<Hecho, Cabecera>;

/** Donde empieza la estructura. Es múltiplo de 64. */
export const BASE = 0x1000;
export const LINEA = 64;
export const DATO = 8;
/** Bytes que hay desde el principio de una casilla con nota hasta la nota. */
export const NOTA = 8;
const CON_NOTA = 16;
/** Números que caben en una línea. */
export const POR_LINEA = LINEA / DATO;
const ELEMENTOS_COMO_POCO = 8;
export const ELEMENTOS_COMO_MUCHO = 1024;
export const CUANTO_COMO_MUCHO = 1000;

export function normalizar({ estrategia, inicial }: Forma): Forma {
  const n = potenciaDeDos(2 * inicial.length - 1, ELEMENTOS_COMO_POCO, ELEMENTOS_COMO_MUCHO);
  return {
    estrategia: ESTRATEGIAS.includes(estrategia) ? estrategia : 'fenwick',
    inicial: rango(0, n).map((orden) =>
      enteroEntre(inicial[orden] ?? 0, -CUANTO_COMO_MUCHO, CUANTO_COMO_MUCHO),
    ),
  };
}

/** Los elementos que hay. Siempre son una potencia de dos. */
export const elementosDe = ({ inicial }: Forma): number => inicial.length;

/** Las casillas que ocupa, con la 0 aunque no se use. */
export function casillasDe({ estrategia, inicial }: Forma): number {
  if (estrategia === 'array') return inicial.length;
  return estrategia === 'segmentos' || estrategia === 'notas' ? 2 * inicial.length : inicial.length + 1;
}

export const bytesPorCasilla = ({ estrategia }: Forma): number => (estrategia === 'notas' ? CON_NOTA : DATO);
export const direccionDe = (forma: Forma, casilla: number): number => BASE + casilla * bytesPorCasilla(forma);

/** El uno más bajo de un número en binario: el de 12, que es 1100, vale 4. */
export const unoMasBajo = (k: number): number => k & -k;

/** El piso de una casilla del árbol de segmentos. La de arriba del todo está en el 0. */
export const pisoDe = (casilla: number): number => 31 - Math.clz32(casilla);

/** Los elementos cuya suma guarda una casilla, o `null` si no guarda la de ninguno. */
export function cubre({ estrategia, inicial }: Forma, casilla: number): Tramo | null {
  if (estrategia === 'array') return { desde: casilla + 1, hasta: casilla + 1 };
  if (casilla === 0) return null;
  if (estrategia === 'prefijos') return { desde: 1, hasta: casilla };
  if (estrategia === 'fenwick') return { desde: casilla - unoMasBajo(casilla) + 1, hasta: casilla };
  const piso = pisoDe(casilla);
  const ancho = inicial.length >> piso;
  const desde = (casilla - (1 << piso)) * ancho + 1;
  return { desde, hasta: desde + ancho - 1 };
}

/** Lo que cubre una casilla que se sabe que guarda alguna suma. */
export function suTramo(forma: Forma, casilla: number): Tramo {
  const tramo = cubre(forma, casilla);
  if (tramo === null) throw new Error(`La casilla ${casilla} no guarda ninguna suma.`);
  return tramo;
}

export const cuantosHay = ({ desde, hasta }: Tramo): number => hasta - desde + 1;

// ---------------------------------------------------------------------------------------------------
// Lo que tiene que haber

export const sumar = (numeros: readonly number[]): number => numeros.reduce((suma, uno) => suma + uno, 0);

/** Los elementos después de una operación, hecha de la manera más simple que hay. */
export const despuesDe = (
  valores: readonly number[],
  { tipo, desde, hasta, cuanto }: Operacion,
): readonly number[] =>
  tipo === 'preguntar'
    ? valores
    : valores.map((valor, orden) => (orden + 1 >= desde && orden + 1 <= hasta ? valor + cuanto : valor));

/** Lo que suman los elementos que cubre cada casilla. */
export function sumasDe(forma: Forma, valores: readonly number[]): readonly number[] {
  const prefijos = [0];
  for (const valor of valores) prefijos.push((prefijos.at(-1) ?? 0) + valor);
  return rango(0, casillasDe(forma)).map((casilla) => {
    const suyos = cubre(forma, casilla);
    return suyos === null ? 0 : (prefijos[suyos.hasta] ?? 0) - (prefijos[suyos.desde - 1] ?? 0);
  });
}

/** La estructura recién construida, sin ninguna nota pendiente. */
export function construir(forma: Forma): EstadoDeIntervalos {
  const memoria: Record<string, number> = {};
  sumasDe(forma, forma.inicial).forEach((suma, casilla) => {
    memoria[direccionDe(forma, casilla)] = suma;
    if (forma.estrategia === 'notas') memoria[direccionDe(forma, casilla) + NOTA] = 0;
  });
  return { forma, memoria: escribirMemoria(memoria), cabecera: { lleva: null, va: [] } };
}

// ---------------------------------------------------------------------------------------------------
// Mirar sin que cuente

function mirar(memoria: string, direccion: number): number {
  const valor = leerMemoria(memoria)[direccion];
  if (valor === undefined) throw new Error(`Nadie ha escrito en 0x${direccion.toString(16)}.`);
  return valor;
}

export const contenido = ({ forma, memoria }: EstadoDeIntervalos, casilla: number): number =>
  mirar(memoria, direccionDe(forma, casilla));

/** La nota de una casilla: lo que le falta por recibir a cada elemento de los que hay debajo. */
export const notaDe = ({ forma, memoria }: EstadoDeIntervalos, casilla: number): number =>
  forma.estrategia === 'notas' ? mirar(memoria, direccionDe(forma, casilla) + NOTA) : 0;

/** Lo que las notas de encima deben todavía a cada elemento de una casilla. */
export function pendienteEncima(estado: EstadoDeIntervalos, casilla: number): number {
  let suma = 0;
  if (estado.forma.estrategia === 'notas')
    for (let encima = casilla >> 1; encima > 0; encima >>= 1) suma += notaDe(estado, encima);
  return suma;
}
