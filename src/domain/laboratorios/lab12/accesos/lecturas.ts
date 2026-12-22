/**
 * De dónde salen las direcciones de una lectura: qué byte pide cada carril de cada warp. Los hilos se
 * numeran seguidos, así que el carril c del warp w es el hilo 32·w + c.
 */
import { tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { CARRILES } from '../comun/bancos.ts';
import { BYTES_POR_LINEA } from '../comun/sectores.ts';

/** Tamaños que una carga trae de una vez a cada carril. */
export const ANCHOS = [4, 8, 16] as const;
export type Ancho = (typeof ANCHOS)[number];

/** Los campos de una partícula: ocho `float`, 32 bytes. */
export const CAMPOS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'masa', 'carga'] as const;

const BYTES_POR_CAMPO = 4;
const BYTES_POR_PARTICULA = CAMPOS.length * BYTES_POR_CAMPO;

export type Lectura =
  /** El hilo i lee el elemento `i · paso` de un vector que empieza `desplazamiento` bytes más allá. */
  | {
      readonly tipo: 'paso';
      readonly paso: number;
      readonly bytes: Ancho;
      readonly desplazamiento: number;
    }
  /**
   * El hilo i lee los primeros `campos` campos de la partícula i. En `structs`, cada partícula tiene sus
   * ocho campos seguidos; en `vectores`, hay un vector para todas las x, otro para todas las y…
   */
  | {
      readonly tipo: 'particulas';
      readonly disposicion: 'structs' | 'vectores';
      readonly campos: number;
    }
  /** Cada hilo lee un `float` cualquiera de una tabla de `kibibytes`. */
  | { readonly tipo: 'azar'; readonly kibibytes: number };

/** Lo que pide una instrucción de carga de un warp. */
export interface Peticion {
  readonly warp: number;
  /** El campo de la partícula que lee, si la lectura es de partículas. */
  readonly campo: string | null;
  readonly bytes: Ancho;
  /** El byte en el que empieza lo que lee cada carril. */
  readonly direcciones: readonly number[];
}

export const MAXIMO_DE_WARPS = 4;
export const MAXIMO_DE_PASO = 64;
export const MAXIMO_DE_KIBIBYTES = 64;

/** Primer byte que no usa ninguna lectura del modelo: 128 hilos, 64 elementos de paso y 16 bytes. */
export const BYTES_DEL_MODELO = 128 * 1024;

/** Sitio de cada vector de un campo: el justo para los hilos del modelo, redondeado a líneas enteras. */
const bytesPorVector = (warps: number): number =>
  Math.ceil((warps * CARRILES * BYTES_POR_CAMPO) / BYTES_POR_LINEA) * BYTES_POR_LINEA;

const carriles = Array.from({ length: CARRILES }, (_, carril) => carril);

const deCadaWarp = <T>(warps: number, hacer: (warp: number) => T): T[] =>
  Array.from({ length: warps }, (_, warp) => hacer(warp));

/** Las peticiones de una lectura, warp a warp y, en cada warp, campo a campo. */
export function peticionesDe(
  lectura: Lectura,
  warps: number,
  azar: Azar,
): { readonly peticiones: readonly Peticion[]; readonly azar: Azar } {
  switch (lectura.tipo) {
    case 'paso': {
      const { paso, bytes, desplazamiento } = lectura;
      return {
        azar,
        peticiones: deCadaWarp(warps, (warp) => ({
          warp,
          campo: null,
          bytes,
          direcciones: carriles.map((carril) => desplazamiento + (warp * CARRILES + carril) * paso * bytes),
        })),
      };
    }
    case 'particulas': {
      const { disposicion, campos } = lectura;
      const direccion = (hilo: number, campo: number): number =>
        disposicion === 'structs'
          ? hilo * BYTES_POR_PARTICULA + campo * BYTES_POR_CAMPO
          : campo * bytesPorVector(warps) + hilo * BYTES_POR_CAMPO;
      return {
        azar,
        peticiones: deCadaWarp(warps, (warp) =>
          CAMPOS.slice(0, campos).map((nombre, campo): Peticion => ({
            warp,
            campo: nombre,
            bytes: BYTES_POR_CAMPO,
            direcciones: carriles.map((carril) => direccion(warp * CARRILES + carril, campo)),
          })),
        ).flat(),
      };
    }
    case 'azar': {
      let actual = azar;
      const palabras = (lectura.kibibytes * 1024) / BYTES_POR_CAMPO;
      const peticiones = deCadaWarp(warps, (warp): Peticion => ({
        warp,
        campo: null,
        bytes: BYTES_POR_CAMPO,
        direcciones: carriles.map(() => {
          const tirada = tirarEntero(actual, 0, palabras - 1);
          actual = tirada.azar;
          return tirada.valor * BYTES_POR_CAMPO;
        }),
      }));
      return { peticiones, azar: actual };
    }
  }
}

const entre = (valor: number, minimo: number, maximo: number): boolean =>
  Number.isInteger(valor) && valor >= minimo && valor <= maximo;

/** Por qué no se puede hacer la lectura, o `null` si se puede. */
export function rechazo(lectura: Lectura): string | null {
  switch (lectura.tipo) {
    case 'paso': {
      const { paso, bytes, desplazamiento } = lectura;
      if (!entre(paso, 0, MAXIMO_DE_PASO)) return `El paso va de 0 a ${MAXIMO_DE_PASO} elementos.`;
      if (!ANCHOS.includes(bytes)) return 'Cada carril lee 4, 8 o 16 bytes de una vez.';
      if (!entre(desplazamiento, 0, BYTES_POR_LINEA - 1)) {
        return `El desplazamiento va de 0 a ${BYTES_POR_LINEA - 1} bytes.`;
      }
      return desplazamiento % bytes === 0
        ? null
        : `Una carga de ${bytes} bytes tiene que empezar en un múltiplo de ${bytes}: con ${desplazamiento} bytes de desplazamiento, la norma de PTX deja el resultado sin definir. En la RTX 4070 Laptop, una carga de 8 bytes que empieza en el byte 4 para el programa con el error «misaligned address».`;
    }
    case 'particulas':
      return entre(lectura.campos, 1, CAMPOS.length)
        ? null
        : `Cada partícula tiene ${CAMPOS.length} campos: se leen de 1 a ${CAMPOS.length}.`;
    case 'azar':
      return entre(lectura.kibibytes, 1, MAXIMO_DE_KIBIBYTES)
        ? null
        : `La tabla mide de 1 a ${MAXIMO_DE_KIBIBYTES} KiB.`;
  }
}

/** Por qué no puede haber tantos warps, o `null` si puede. */
export const rechazoDeWarps = (warps: number): string | null =>
  entre(warps, 1, MAXIMO_DE_WARPS) ? null : `El modelo lee con 1 a ${MAXIMO_DE_WARPS} warps.`;
