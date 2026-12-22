/** Las frases del banco. Son las mismas en todas las simulaciones y se leen igual en pantalla y en papel. */

export const rotuloDePaso = (paso: number, pasos: number, momento: string | null): string =>
  `Paso ${paso} de ${pasos}${momento === null ? '' : ` · ${momento}`}`;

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

export const SIN_EMPEZAR = 'Todavía no ha ocurrido nada.';

export function resultadoDeApuesta(
  opciones: readonly string[],
  apostada: number | 'pasada',
  correcta: number,
): string {
  const buena = `«${opciones[correcta] ?? ''}»`;
  if (apostada === 'pasada') return `La respuesta es ${buena}.`;
  return apostada === correcta ? `Aciertas: ${buena}.` : `No es esa: acierta ${buena}.`;
}

export const hastaElHorizonte = (pasos: number): string =>
  pasos === 1 ? 'En el primer paso.' : `En los primeros ${pasos} pasos.`;
