/** Los registros de un HyperLogLog, con hashes de 32 bits. */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';

export const BITS_DEL_HASH = 32;

/** El hash de un visitante. Un generador al azar revuelve su semilla, que es lo que se le pide a un hash. */
export const hashDe = (visitante: number): number =>
  Math.floor(tirarReal(crearAzar(visitante)).valor * 2 ** BITS_DEL_HASH);

export interface Lectura {
  /** El número que forman los primeros bits. */
  readonly registro: number;
  /** Los ceros seguidos que hay detrás. */
  readonly ceros: number;
}

/** Con `bits` se elige el registro, y los demás son para contar ceros. */
export const leer = (hash: number, bits: number): Lectura => ({
  registro: hash >>> (BITS_DEL_HASH - bits),
  ceros: Math.min(Math.clz32(hash << bits), BITS_DEL_HASH - bits),
});

/** Lo que tiene apuntado cada uno: uno más que la racha de ceros más larga que le ha llegado, o cero si no ha llegado nadie. */
export type Registros = readonly number[];

export const vacios = (bits: number): Registros => Array.from({ length: 2 ** bits }, () => 0);

export function pasan(registros: Registros, visitantes: readonly number[]): Registros {
  const bits = Math.log2(registros.length);
  const apuntan = [...registros];
  for (const visitante of visitantes) {
    const { registro, ceros } = leer(hashDe(visitante), bits);
    apuntan[registro] = Math.max(apuntan[registro] ?? 0, ceros + 1);
  }
  return apuntan;
}

export const juntar = (unos: Registros, otros: Registros): Registros =>
  unos.map((apunta, cual) => Math.max(apunta, otros[cual] ?? 0));

/** Lo que quita la desviación que tendría siempre hacia el mismo lado. Los tamaños pequeños llevan la suya. */
const constantePara = (cuantos: number): number =>
  new Map([
    [16, 0.673],
    [32, 0.697],
    [64, 0.709],
  ]).get(cuantos) ?? 0.7213 / (1 + 1.079 / cuantos);

/** Cuántos distintos han pasado, a ojo del aparato. Con pocos visitantes se cuentan los registros vacíos. */
export function estimar(registros: Registros): number {
  const m = registros.length;
  const inversos = registros.reduce((suma, apunta) => suma + 2 ** -apunta, 0);
  const estimacion = (constantePara(m) * m * m) / inversos;
  const quedanVacios = registros.filter((apunta) => apunta === 0).length;
  return estimacion <= 2.5 * m && quedanVacios > 0 ? m * Math.log(m / quedanVacios) : estimacion;
}

/** La constante del error, con las que da el artículo para los tamaños pequeños. */
const delError = (cuantos: number): number =>
  new Map([
    [16, 1.106],
    [32, 1.07],
    [64, 1.054],
    [128, 1.046],
  ]).get(cuantos) ?? 1.039;

/** Lo que se aparta de media, en tanto por uno. */
export const errorTipico = (registros: number): number => delError(registros) / Math.sqrt(registros);
