/** Los programas del capítulo en el que todavía no hay lenguajes, escritos para la CPU mínima. */
import { ensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { SIETE_POR_TRES } from '#dominio/instrumentos/ins-cpu-minima/programas.ts';

/** La multiplicación, recién hecha 7 · 3, con un 5 y un 4 puestos encima del 7 y del 3. */
export const OTRA_CUENTA = SIETE_POR_TRES.with(13, 21).with(14, 5).with(15, 4);

/** Las dos órdenes que borran la suma, y detrás las nueve de antes tal como estaban. */
export const SIN_RENUMERAR = ensamblar([
  'LOAD 11',
  'STORE 13',
  'LOAD 13',
  'ADD 14',
  'STORE 13',
  'LOAD 15',
  'ADD 12',
  'STORE 15',
  'JZ 8',
  'JUMP 0',
  'HALT',
  0,
  255,
  21,
  5,
  4,
]);

/** El mismo programa con los dos saltos corregidos. */
export const RENUMERADO = SIN_RENUMERAR.with(8, 106).with(9, 82);

/** Dobla dos veces lo que hay en la celda 10, con una sola copia de las órdenes de doblar. */
export const DOBLA_DOS_VECES = ensamblar([
  'LOAD 11',
  'JUMP 5',
  'LOAD 12',
  'JUMP 5',
  'HALT',
  'STORE 9',
  'LOAD 10',
  'ADD 10',
  'STORE 10',
  0,
  5,
  'JUMP 2',
  'JUMP 4',
]);

/** Una subrutina que se llama a sí misma mientras no llegue a cero lo que hay en la celda 14. */
export const SE_LLAMA = (veces: number): readonly number[] =>
  ensamblar([
    'LOAD 11',
    'JUMP 3',
    'HALT',
    'STORE 10',
    'LOAD 14',
    'JZ 10',
    'ADD 13',
    'STORE 14',
    'LOAD 12',
    'JUMP 3',
    0,
    'JUMP 2',
    'JUMP 10',
    255,
    veces,
  ]);
