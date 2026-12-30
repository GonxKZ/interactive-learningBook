/** Por dónde va el plano de corte según lo que quita. */
import { mezcla } from './algebra.ts';
import type { Corte } from './montaje.ts';

/**
 * A qué distancia del eje queda el plano. `quita` va de 0, que no toca nada, a 1. Cerca del eje avanza despacio, para
 * elegir bien la sección; cuanto más lejos, más deprisa, hasta el borde de la pieza.
 */
export function distanciaDelCorte({ recorrido, borde = recorrido }: Corte, quita: number): number {
  const t = 1 - 2 * quita;
  return t * mezcla(recorrido, Math.max(borde, recorrido), Math.abs(t) ** 3);
}
