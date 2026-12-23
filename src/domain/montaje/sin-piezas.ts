/**
 * Un montaje sin unas piezas: sus sólidos y, si se entraba en una de ellas, todo lo de dentro.
 *
 * Hay que darle también las partes de lo que se quita (`loQueFaltaSin` las trae): si no, se quedan flotando donde estaban.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Montaje } from './montaje.ts';

export function sinPiezas(montaje: Montaje, seVan: ReadonlySet<IdPieza>): Montaje {
  const { dentro, ...fuera } = montaje;
  const solidos = montaje.solidos.filter(({ pieza }) => pieza === undefined || !seVan.has(pieza));
  if (dentro === undefined || seVan.has(dentro.pieza)) return { ...fuera, solidos };
  return { ...fuera, solidos, dentro: { ...dentro, montaje: sinPiezas(dentro.montaje, seVan) } };
}
