/** La regla de los pasos. Cada marca vale diez veces la anterior, y así caben juntos 1 paso y un millón. */
import { PACIENCIA } from '#dominio/instrumentos/ins-diagonal-contra-un-decisor/decisores.ts';

export const MARCAS = [1, 10, 100, 1000, 10_000, 100_000, 1_000_000] as const;

/** Dónde cae un número de pasos, de 0 a 1. */
export const enLaRegla = (pasos: number): number =>
  Math.min(1, Math.max(0, Math.log10(Math.max(1, pasos)) / Math.log10(PACIENCIA)));
