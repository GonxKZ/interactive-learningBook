/**
 * De dónde salen las direcciones de un warp: la palabra de 4 bytes que pide cada uno de sus 32 carriles.
 * Son los patrones que la guía de CUDA usa para explicar los bancos (paso, columna de una matriz), la
 * columna de una matriz con las filas barajadas y el de la FFT, que lee sus datos con los bits del índice
 * al revés.
 */
import { tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { CARRILES } from './bancos.ts';

export type Patron =
  /** El carril k pide la palabra `inicio + k · paso`. */
  | { readonly tipo: 'paso'; readonly paso: number; readonly inicio: number }
  /**
   * Cada carril lee una fila de la misma columna de una matriz de 32 columnas, con `relleno` columnas
   * de más al final de cada fila.
   */
  | { readonly tipo: 'columna'; readonly columna: number; readonly relleno: number }
  /**
   * La misma columna de una matriz de 32 columnas que guarda barajada cada fila: el elemento de la fila f
   * y la columna c está en el sitio `c XOR f` de su fila. No gasta ni una palabra de más.
   */
  | { readonly tipo: 'columna-barajada'; readonly columna: number }
  /**
   * El carril k lee el elemento cuyo índice tiene los `bits` bits de k al revés. Con relleno, cada 32
   * elementos se deja una palabra libre.
   */
  | { readonly tipo: 'bits-al-reves'; readonly bits: number; readonly relleno: number };

/** Palabras de la memoria del modelo: 8 KiB, suficientes para todos los patrones. */
export const PALABRAS = 2048;

const CARRIL = Array.from({ length: CARRILES }, (_, carril) => carril);

/** Los `bits` bits más bajos de `valor`, en orden inverso. */
export function alReves(valor: number, bits: number): number {
  let resultado = 0;
  for (let bit = 0; bit < bits; bit += 1) resultado = (resultado << 1) | ((valor >> bit) & 1);
  return resultado;
}

/** La palabra que pide cada carril. */
export function palabrasDe(patron: Patron): readonly number[] {
  switch (patron.tipo) {
    case 'paso':
      return CARRIL.map((carril) => patron.inicio + carril * patron.paso);
    case 'columna':
      return CARRIL.map((carril) => carril * (CARRILES + patron.relleno) + patron.columna);
    case 'columna-barajada':
      return CARRIL.map((carril) => carril * CARRILES + (patron.columna ^ carril));
    case 'bits-al-reves':
      return CARRIL.map((carril) => {
        const elemento = alReves(carril, patron.bits);
        return elemento + Math.floor(elemento / CARRILES) * patron.relleno;
      });
  }
}

const entre = (valor: number, minimo: number, maximo: number): boolean =>
  Number.isInteger(valor) && valor >= minimo && valor <= maximo;

const COLUMNA_FUERA = 'La columna tiene que estar entre 0 y 31.';

/** Por qué no se puede usar el patrón, o `null` si se puede. */
export function rechazo(patron: Patron): string | null {
  switch (patron.tipo) {
    case 'paso':
      if (!entre(patron.paso, 0, 64)) return 'El paso tiene que ser un entero entre 0 y 64.';
      return entre(patron.inicio, 0, 63) ? null : 'El inicio tiene que ser un entero entre 0 y 63.';
    case 'columna':
      if (!entre(patron.columna, 0, CARRILES - 1)) return COLUMNA_FUERA;
      return entre(patron.relleno, 0, 4) ? null : 'El relleno va de 0 a 4 columnas.';
    case 'columna-barajada':
      return entre(patron.columna, 0, CARRILES - 1) ? null : COLUMNA_FUERA;
    case 'bits-al-reves':
      if (!entre(patron.bits, 5, 10)) return 'Los índices tienen que ser de 5 a 10 bits.';
      return entre(patron.relleno, 0, 1) ? null : 'El relleno es de 0 o 1 palabras cada 32.';
  }
}

/** Una palabra al azar entre 0 y `rango - 1` para cada carril. */
export function palabrasAlAzar(
  azar: Azar,
  rango: number,
): { readonly palabras: readonly number[]; readonly azar: Azar } {
  const palabras: number[] = [];
  let actual = azar;
  for (const _ of CARRIL) {
    const tirada = tirarEntero(actual, 0, rango - 1);
    palabras.push(tirada.valor);
    actual = tirada.azar;
  }
  return { palabras, azar: actual };
}
