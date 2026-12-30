/** Las frases del banco. Son las mismas en todas las simulaciones y se leen igual en pantalla y en papel. */

export const rotuloDePaso = (paso: number, pasos: number, momento: string | null): string =>
  `Paso ${paso} de ${pasos}${momento === null ? '' : ` · ${momento}`}`;

/**
 * El sitio que se le guarda. La historia del lector puede tener más pasos que la del libro y durar más: se cuentan
 * tres cifras en los pasos y dos más en el reloj.
 */
export const elRotuloMasLargo = (pasos: number, momento: string | null): string =>
  rotuloDePaso(Math.max(pasos, 999), Math.max(pasos, 999), momento === null ? null : `${momento}00`);

export function avisoDeFuturo(decisiones: number): string {
  if (decisiones === 0) return 'Desde aquí la historia sigue de otra manera.';
  return decisiones === 1
    ? 'Desde aquí la historia sigue de otra manera. La decisión que habías tomado más adelante ya no cuenta.'
    : `Desde aquí la historia sigue de otra manera. Las ${decisiones} decisiones que habías tomado más adelante ya no cuentan.`;
}

export const CIERRES = {
  terminada: 'Aquí acaba: no queda nada por ocurrir.',
  cortada: 'La escena se corta aquí, pero la simulación puede seguir.',
} as const;

export const LO_ELIGES_TU = 'Lo siguiente lo eliges tú:';
export const ESTA_ES_TU_HISTORIA = 'Esta ya es tu historia.';
export const SIN_EMPEZAR = 'Todavía no ha ocurrido nada.';

const citada = (opciones: readonly string[], cual: number): string => `«${opciones[cual] ?? ''}»`;

/** El resultado más largo de los tres: la solapa reserva sitio para él antes de saber cuál saldrá. */
export const noEsEsa = (opciones: readonly string[], correcta: number): string =>
  `No es esa: acierta ${citada(opciones, correcta)}.`;

export function resultadoDeApuesta(
  opciones: readonly string[],
  apostada: number | 'pasada',
  correcta: number,
): string {
  const buena = citada(opciones, correcta);
  if (apostada === 'pasada') return `La respuesta es ${buena}.`;
  return apostada === correcta ? `Aciertas: ${buena}.` : noEsEsa(opciones, correcta);
}

export const hastaElHorizonte = (pasos: number): string =>
  pasos === 1 ? 'En el primer paso.' : `En los primeros ${pasos} pasos.`;
