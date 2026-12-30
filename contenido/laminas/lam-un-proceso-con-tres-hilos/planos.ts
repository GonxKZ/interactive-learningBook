/**
 * Dónde está cada cosa. Cada hilo tiene su columna: B a la izquierda, porque su pila está en direcciones más bajas, A en
 * medio y `main` a la derecha. De atrás adelante, la memoria, los procesadores y el núcleo.
 */
import type { V3 } from '#dominio/montaje/montaje.ts';
import type { Quien } from './casos.ts';
import { EN_LA_TARJETA, ESCALON } from '../lam-anatomia-de-un-proceso/solidos.ts';

/** El centro de algo a lo ancho, contando desde el centro de su columna, y lo que mide. */
export type Tramo = readonly [dx: number, ancho: number];

/* ---- Las columnas ---- */

export const ANCHO = 9.5;
/** Entre columna y columna cabe un hilo de cobre. Por el de la izquierda pasan los que van a lo común. */
export const PASILLO = 5.15;
const DE_UN_HILO = { x: 0, guarda: [-4.5, 0.5], pila: [-1.2, 5.9], propio: [3.3, 2.9] } as const;
/** Lo de `main` va al revés: su bloque propio no está en su pila, sino en un trozo aparte, en direcciones más bajas. */
export const COLUMNAS = {
  b: { ...DE_UN_HILO, x: -10.3 },
  a: DE_UN_HILO,
  main: { x: 10.3, guarda: null, pila: [1.5, 6.5], propio: [-3.3, 2.9] },
} as const satisfies Readonly<
  Record<
    Quien,
    { readonly x: number; readonly guarda: Tramo | null; readonly pila: Tramo; readonly propio: Tramo }
  >
>;
export const QUIENES = ['a', 'b', 'main'] as const satisfies readonly Quien[];

/* ---- La memoria ---- */

export const MEMORIA = { z: -12.2, fondo: 14 } as const;
/** Detrás, lo que es del programa. Delante, lo de cada hilo. Entre una hilera y otra caben dos hilos de cobre. */
export const DETRAS = { z: -16, fondo: 5.8 } as const;
export const DELANTE = { z: -8.75, fondo: 6.9 } as const;
export const ENTRE_HILERAS = { cerca: -12.45, lejos: -12.85 } as const;

/** Las dos funciones que se enseñan, a los lados, y en medio las variables globales. */
export const DE_UNA_FUNCION = 7.6;
export const FUNCIONES = [-11.25, 11.25] as const;
export const GLOBAL = { x: -1.875, ancho: 10.35 } as const;
export const PUNTERO = { x: 5.375, ancho: 3.35 } as const;

/** Lo que baja cada renglón. El primero es el nombre de la función. */
const RENGLON = 1.12;
export const zDelRenglon = (renglon: number): number => (renglon - 2) * RENGLON;

/** Cada llamada a medias tapa parte de la anterior, y la pila crece hacia la izquierda, donde bajan las direcciones. */
export const HOJA = { z: -9.55, ancho: 2.4, fondo: 5, asoma: 1.65 } as const;
export const enLaPila = (quien: Quien, cual: number): V3 => {
  const {
    x,
    pila: [dx, ancho],
  } = COLUMNAS[quien];
  return [x + dx + (ancho - HOJA.ancho) / 2 - 0.1 - cual * HOJA.asoma, ESCALON + 0.2 + cual * 0.26, HOJA.z];
};
/** El nombre de la pila va delante, y entre él y las hojas queda sitio para el hilo que señala la última. */
export const NOMBRE_DE_LA_PILA = -5.95;
export const AL_PIE_DE_LAS_HOJAS = -6.8;

/** Un punto del bloque propio de un hilo, contando desde su centro. */
export const enLoPropio = (quien: Quien, dz: number): V3 => {
  const {
    x,
    propio: [dx],
  } = COLUMNAS[quien];
  return [x + dx, ESCALON + 0.4, DELANTE.z + dz];
};

/* ---- Los procesadores ---- */

export const PROCESADOR = { z: -1.1, fondo: 5.4, alto: ESCALON } as const;
/** Por dónde van los hilos de cobre entre los procesadores y la memoria. */
export const ZANJA = -4.5;

/** Los registros que se dibujan. Van en la misma fila en el procesador y en la ficha: lo que se guarda es una copia. */
export const REGISTROS = [
  { cual: 'siguiente', nombre: 'rip', en: [-3.3, 2.9] },
  { cual: 'eax', nombre: 'eax', en: [-0.5, 2.5] },
  { cual: 'pila', nombre: 'rsp', en: [1.8, 1.9] },
  { cual: 'propio', nombre: 'fs', en: [3.8, 1.9] },
] as const satisfies readonly {
  readonly cual: string;
  readonly nombre: string;
  readonly en: Tramo;
}[];
export type Registro = (typeof REGISTROS)[number]['cual'];
/** El fondo del papel en el que va el valor de cada uno, y dónde se pone en el procesador y en la ficha. */
export const DE_UN_VALOR = { fondo: 1.6, enElProcesador: -2.85, enLaFicha: 4.1 } as const;
export const xDelRegistro = (columna: Quien, fila: number): number =>
  COLUMNAS[columna].x + (REGISTROS[fila]?.en[0] ?? 0);
export const enElProcesador = (procesador: Quien, fila: number): V3 => [
  xDelRegistro(procesador, fila),
  PROCESADOR.alto + 0.06,
  DE_UN_VALOR.enElProcesador,
];
export const enLaFicha = (quien: Quien, fila: number): V3 => [
  xDelRegistro(quien, fila),
  EN_LA_TARJETA + 0.06,
  DE_UN_VALOR.enLaFicha,
];

/* ---- El núcleo ---- */

/** Todo lo dorado. Delante de las fichas y de lo común queda un borde para el nombre de cada cosa. */
export const NUCLEO = { z: 12.4, fondo: 20.2 } as const;
export const BANDEJA = { z: 8.15, fondo: 11.3 } as const;
export const FICHA = { z: 7.6, fondo: 9.8 } as const;
/** La tarjeta de los registros, detrás, y las otras tres, delante. */
export const GUARDADOS = { z: 5.05, fondo: 4.1 } as const;
export const DE_LA_FICHA = { z: 9.25, fondo: 3.9 } as const;
export const TARJETAS = {
  numero: [-3.25, 3],
  estado: [0, 3.2],
  senales: [3.25, 3],
} as const satisfies Readonly<Record<string, Tramo>>;

export const COMUN = { z: 17.45, fondo: 6.7 } as const;
/** Lo común, en una sola hilera. */
export const DE_LO_COMUN = { z: 16.85, fondo: 5 } as const;
export const COMUNES = {
  numero: [-12.65, 4.8],
  tablas: [-6.5, 7],
  descriptores: [1.1, 7.6],
  manejadores: [7.65, 4.7],
  carpeta: [12.65, 4.7],
} as const satisfies Readonly<Record<string, Tramo>>;
export type Comun = keyof typeof COMUNES;

/** Cada fila de la tabla de descriptores, con su nombre debajo. */
export const zDeLaFila = (fila: number): number => DE_LO_COMUN.z - 1.95 + fila;

/** Un punto encima de una tarjeta de lo común, contando desde su centro. */
export const enLoComun = (cual: Comun, dx = 0, dz = 0): V3 => [
  COMUNES[cual][0] + dx,
  EN_LA_TARJETA,
  DE_LO_COMUN.z + dz,
];
