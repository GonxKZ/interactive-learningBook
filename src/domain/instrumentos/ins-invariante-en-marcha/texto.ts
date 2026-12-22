/** Cómo se escriben las cuentas del bucle, y la forma común de sus piezas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Pareja } from './bucle.ts';

/** «1071 = 2 × 462 + 147». */
export const dividir = ({ a, b }: Pareja): string => `${a} = ${Math.floor(a / b)} × ${b} + ${a % b}`;

/** Una pieza que no es parte de ninguna otra ni se relaciona con ninguna, salvo que diga lo contrario. */
export const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...pieza });
