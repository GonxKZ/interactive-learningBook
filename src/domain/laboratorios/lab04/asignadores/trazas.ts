/**
 * Tramos de lo que piden y liberan dos programas de verdad, grabados con
 * `pruebas/lab04/asignadores/grabar.c` en Ubuntu con glibc 2.43. De cada grabación se ha cortado un tramo
 * de 32 operaciones, y lo que nació antes de él no cuenta.
 *
 * Un número positivo pide esos bytes; uno negativo, −K, libera la petición K del tramo.
 */
import type { Orden } from './motor.ts';

/** `python3 -I -S -c pass` (Python 3.14.4 con `PYTHONMALLOC=malloc`), desde la operación 1610 de 4448. */
export const ARRANCAR_PYTHON = [
  26, -1, 32, -2, 32, -3, 12, 8, 8, 12, -4, -5, 20, 68, 20, 20, 68, 92, 8, 80, -14, 16, 128, -16, 24, 24, 92,
  80, 128, -13, -15, -17,
] as const;

/** `gcc -O2 -c` de una función de una línea (el proceso `cc1` de GCC 15.2), desde la operación 7714 de 12 949. */
export const COMPILAR_UN_ARCHIVO = [
  8, 24, -2, -1, 136, 8, 72, 24, 8, 56, 32, 32, -10, -8, -7, -4, -9, 200, 24, 24, 8, 112, 208, 24, 24, 24, 8,
  112, -13, -17, -19, -12,
] as const;

/** Las órdenes de un tramo. La petición K se llama `pK`. */
export function ordenesDeLaTraza(traza: readonly number[]): readonly Orden[] {
  let pedidas = 0;
  return traza.map((numero): Orden => {
    if (numero < 0) return { tipo: 'liberar', id: `p${-numero}` };
    pedidas += 1;
    return { tipo: 'pedir', id: `p${pedidas}`, bytes: numero };
  });
}
