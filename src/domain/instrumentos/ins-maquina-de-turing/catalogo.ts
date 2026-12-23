/** Las cinco máquinas del capítulo, con las mismas filas que las del programa `maquinas.c`. */
import { SE_PARA } from './maquina.ts';
import type { Maquina, Orden } from './maquina.ts';

/** Una fila escrita como en C: estado, lee, escribe, hacia dónde se mueve y a qué estado pasa. */
const fila = (estado: string, lee: string, escribe: string, mueve: 1 | -1, sigue: string): Orden => ({
  estado,
  lee,
  escribe,
  mueve,
  sigue,
});

const enBlanco = (tabla: readonly Orden[], inicio: string): Maquina => ({ tabla, entrada: '', inicio });

/** El ejemplo I de Turing, §3, p. 233. */
export const ceroUno = enBlanco(
  [
    fila('b', ' ', '0', 1, 'c'),
    fila('c', ' ', ' ', 1, 'e'),
    fila('e', ' ', '1', 1, 'f'),
    fila('f', ' ', ' ', 1, 'b'),
  ],
  'b',
);

const TABLA_DE_SUMAR: readonly Orden[] = [
  fila('a', '9', '0', -1, 'a'),
  ...Array.from({ length: 9 }, (_, cifra) => fila('a', String(cifra), String(cifra + 1), -1, SE_PARA)),
  fila('a', ' ', '1', -1, SE_PARA),
];

/** La cabeza empieza sobre la última cifra. */
export const sumarUno = (numero: string): Maquina => ({
  tabla: TABLA_DE_SUMAR,
  entrada: numero,
  inicio: 'a',
  cabeza: Math.max(0, numero.length - 1),
});

export const idaYVuelta = enBlanco([fila('a', ' ', ' ', 1, 'b'), fila('b', ' ', ' ', -1, 'a')], 'a');

export const cuatroEstados = enBlanco(
  [
    fila('a', ' ', '1', 1, 'b'),
    fila('a', '1', '1', -1, 'b'),
    fila('b', ' ', '1', -1, 'a'),
    fila('b', '1', ' ', -1, 'c'),
    fila('c', ' ', '1', 1, SE_PARA),
    fila('c', '1', '1', -1, 'd'),
    fila('d', ' ', '1', 1, 'd'),
    fila('d', '1', ' ', 1, 'a'),
  ],
  'a',
);

/** Se para después de 47 176 870 pasos, según `maquinas.c`. Aquí no se llega tan lejos. */
export const cincoEstados = enBlanco(
  [
    fila('a', ' ', '1', 1, 'b'),
    fila('a', '1', '1', -1, 'c'),
    fila('b', ' ', '1', 1, 'c'),
    fila('b', '1', '1', 1, 'b'),
    fila('c', ' ', '1', 1, 'd'),
    fila('c', '1', ' ', -1, 'e'),
    fila('d', ' ', '1', -1, 'a'),
    fila('d', '1', '1', -1, 'd'),
    fila('e', ' ', '1', 1, SE_PARA),
    fila('e', '1', ' ', -1, 'a'),
  ],
  'a',
);
