/**
 * Moverse por el dibujo con las flechas del teclado.
 *
 * La flecha lleva a la pieza que el ojo espera: la más cercana en esa dirección, prefiriendo la que
 * está alineada. Entrar en una pieza o salir de ella es otro gesto, así que el contenedor y sus partes
 * no compiten aquí.
 */
import { bajoDe, centro, contiene, derechaDe } from './geometria.ts';
import type { Caja } from './geometria.ts';

export type Rumbo = 'arriba' | 'abajo' | 'izquierda' | 'derecha';

export interface Candidata<T extends string> {
  readonly id: T;
  readonly caja: Caja;
}

/** Separación entre dos intervalos; cero si se solapan. */
const separacion = (a0: number, a1: number, b0: number, b1: number): number => Math.max(0, b0 - a1, a0 - b1);

/** Desviarse del eje cuenta el doble que avanzar: entre dos casi igual de cerca gana la alineada. */
const PESO_DEL_DESVIO = 2;

export function vecinaEn<T extends string>(
  rumbo: Rumbo,
  desde: Caja,
  candidatas: readonly Candidata<T>[],
): T | null {
  const origen = centro(desde);
  const horizontal = rumbo === 'derecha' || rumbo === 'izquierda';
  const signo = rumbo === 'derecha' || rumbo === 'abajo' ? 1 : -1;
  let mejor: { readonly id: T; readonly puntos: number; readonly avance: number } | null = null;
  for (const { id, caja } of candidatas) {
    if (contiene(caja, desde) || contiene(desde, caja)) continue;
    const destino = centro(caja);
    const avance = signo * (horizontal ? destino.x - origen.x : destino.y - origen.y);
    if (avance <= 0) continue;
    const hueco = horizontal
      ? separacion(desde.x, derechaDe(desde), caja.x, derechaDe(caja))
      : separacion(desde.y, bajoDe(desde), caja.y, bajoDe(caja));
    const desvio = horizontal
      ? separacion(desde.y, bajoDe(desde), caja.y, bajoDe(caja))
      : separacion(desde.x, derechaDe(desde), caja.x, derechaDe(caja));
    const puntos = hueco + PESO_DEL_DESVIO * desvio;
    if (mejor === null || puntos < mejor.puntos || (puntos === mejor.puntos && avance < mejor.avance)) {
      mejor = { id, puntos, avance };
    }
  }
  return mejor?.id ?? null;
}
