/** Los programas de la CPU mínima que usan el capítulo y sus dos instrumentos. */
import { ensamblar } from './maquina.ts';

export const DOS_NUMEROS = ensamblar(['LOAD 10', 'ADD 11', 'STORE 12', 'HALT', 0, 0, 0, 0, 0, 0, 5, 3]);

export const SIETE_POR_TRES = ensamblar([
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
  0,
  0,
  255,
  0,
  7,
  3,
]);

/** Suma los números que hay desde la celda 10 hasta un cero, y reescribe su primera orden en cada vuelta. */
export const SUMAR_LISTA = ensamblar([
  'LOAD 10',
  'JZ 15',
  'ADD 9',
  'STORE 9',
  'LOAD 0',
  'ADD 8',
  'STORE 0',
  'JUMP 0',
  1,
  0,
  5,
  3,
  1,
  4,
  2,
  0,
]);

/** La misma suma escrita orden a orden, sin bucle. */
export const SUMAR_SEGUIDO = ensamblar([
  'LOAD 10',
  'ADD 11',
  'ADD 12',
  'ADD 13',
  'ADD 14',
  'STORE 9',
  'HALT',
  0,
  0,
  0,
  5,
  3,
  1,
  4,
  2,
  0,
]);
