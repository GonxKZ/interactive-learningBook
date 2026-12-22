/**
 * Un asignador que se fía de quien lo usa. Delante de cada bloque guarda su tamaño, y dentro de cada
 * bloque libre, dónde está el siguiente libre de su tamaño. Todo eso vive en la misma memoria que escribe
 * el programa, y nadie comprueba nada: lo que pasa después de un error sale solo, de leer esos bytes.
 *
 * `pruebas/lab04/errores/interprete.c` lleva el mismo asignador en C, y los dos dan lo mismo.
 */
import { ceros, leerEntero, ponerBytes, trocear } from './bytes.ts';
import type { Bytes } from './bytes.ts';

export const TERRENO = 256;
export const CABECERA = 8;
/** El mayor tamaño con lista propia. Es también lo más que se puede pedir en esta mesa. */
export const MAYOR_BLOQUE = 96;

export interface Confiado {
  readonly memoria: Bytes;
  /** Primer byte sin repartir. */
  readonly cima: number;
  /**
   * El primer bloque libre de cada tamaño, que es la clave. Son los 8 bytes tal cual: si alguien ha
   * escrito encima de un enlace, aquí puede acabar cualquier cosa.
   */
  readonly cabezas: Readonly<Record<number, Bytes>>;
  /**
   * Los trozos que ha cortado de la cima, para dibujarlos. El asignador no los mira nunca: solo sabe lo
   * que dicen las cabeceras.
   */
  readonly cortes: readonly Corte[];
}

export interface Corte {
  /** Dónde empiezan sus datos, detrás de la cabecera. */
  readonly direccion: number;
  readonly mide: number;
}

export const CONFIADO_VACIO: Confiado = { memoria: ceros(TERRENO), cima: 0, cabezas: {}, cortes: [] };

/** ¿Está ese trozo entero en el terreno? Si no, el proceso de verdad moriría o pisaría algo de otro. */
export const cabeEn = (desde: number, bytes: number): boolean => desde >= 0 && desde + bytes <= TERRENO;

const NULO = ceros(CABECERA);
const cabezaDe = ({ cabezas }: Confiado, mide: number): Bytes => cabezas[mide] ?? NULO;
const direccionEn = (enlace: Bytes): number => leerEntero(enlace, 0, CABECERA);

export const redondearA8 = (bytes: number): number => Math.ceil(bytes / 8) * 8;

export type Pedido =
  | { readonly clase: 'nuevo' | 'reutilizado'; readonly direccion: number; readonly estado: Confiado }
  | { readonly clase: 'sin-sitio' }
  /** La lista llevaba a una dirección que no existe. */
  | { readonly clase: 'fuera'; readonly direccion: number };

export function pedir(estado: Confiado, bytes: number): Pedido {
  const { memoria, cima, cabezas } = estado;
  const mide = redondearA8(bytes);
  const libre = direccionEn(cabezaDe(estado, mide));
  if (libre !== 0) {
    if (!cabeEn(libre, CABECERA)) return { clase: 'fuera', direccion: libre };
    const siguiente = memoria.slice(libre, libre + CABECERA);
    return {
      clase: 'reutilizado',
      direccion: libre,
      estado: { ...estado, cabezas: { ...cabezas, [mide]: siguiente } },
    };
  }
  const direccion = cima + CABECERA;
  if (!cabeEn(cima, CABECERA + mide)) return { clase: 'sin-sitio' };
  return {
    clase: 'nuevo',
    direccion,
    estado: {
      ...estado,
      memoria: ponerBytes(memoria, cima, trocear(mide, CABECERA)),
      cima: direccion + mide,
      cortes: [...estado.cortes, { direccion, mide }],
    },
  };
}

export type Liberado =
  | { readonly clase: 'a-la-lista'; readonly mide: number; readonly estado: Confiado }
  /** La cabecera dice un tamaño que no existe: el bloque no va a ninguna lista. */
  | { readonly clase: 'perdido' }
  /** Ni siquiera hay sitio para una cabecera delante. */
  | { readonly clase: 'fuera'; readonly direccion: number };

export function liberar(estado: Confiado, direccion: number): Liberado {
  const { memoria, cabezas } = estado;
  const cabecera = direccion - CABECERA;
  if (!cabeEn(cabecera, CABECERA)) return { clase: 'fuera', direccion: cabecera };
  const mide = leerEntero(memoria, cabecera, CABECERA);
  if (mide === 0 || mide > MAYOR_BLOQUE || mide % 8 !== 0) return { clase: 'perdido' };
  return {
    clase: 'a-la-lista',
    mide,
    estado: {
      ...estado,
      memoria: ponerBytes(memoria, direccion, cabezaDe(estado, mide)),
      cabezas: { ...cabezas, [mide]: trocear(direccion, CABECERA) },
    },
  };
}

/** Los bloques libres de una lista, en orden, hasta que se acaba, da la vuelta o se sale del terreno. */
export function recorrerLista(
  estado: Confiado,
  mide: number,
): { readonly libres: readonly number[]; readonly acaba: 'bien' | 'en-bucle' | 'fuera' } {
  const libres: number[] = [];
  let actual = direccionEn(cabezaDe(estado, mide));
  while (actual !== 0) {
    if (!cabeEn(actual, CABECERA)) return { libres, acaba: 'fuera' };
    if (libres.includes(actual)) return { libres, acaba: 'en-bucle' };
    libres.push(actual);
    actual = leerEntero(estado.memoria, actual, CABECERA);
  }
  return { libres, acaba: 'bien' };
}
