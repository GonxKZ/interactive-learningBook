/**
 * Qué se enciende al hablar de una pieza, en la estampa y en el aire. Muchas piezas no están dibujadas: «alrededor de la
 * llamada» son cuatro terrazas, y la fila de una memoria, sus celdas.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import { niveles } from '../montaje/montaje.ts';
import type { Montaje } from '../montaje/montaje.ts';

export interface QueHay {
  readonly dibujadas: ReadonlySet<IdPieza>;
  /** De qué es parte cada pieza. La que no es parte de nada no está. */
  readonly padres: ReadonlyMap<IdPieza, IdPieza>;
  /** La que se mira al hablar de una que no se dibuja, si lo dice su relato. */
  readonly seVeEn?: IdPieza | undefined;
}

/** Las piezas que se ven en un montaje, también las de dentro. */
export const dibujadasEn = (montaje: Montaje): ReadonlySet<IdPieza> =>
  new Set(
    niveles(montaje).flatMap(({ solidos }) =>
      solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])),
    ),
  );

function lasQueContienen(pieza: IdPieza, padres: QueHay['padres']): readonly IdPieza[] {
  const madre = padres.get(pieza);
  return madre === undefined ? [] : [madre, ...lasQueContienen(madre, padres)];
}

/**
 * La pieza, si está dibujada, y si no, todas las que tiene dentro. De la que no tiene nada dibujado, la que diga su relato
 * o, si no dice ninguna, lo primero que la contiene y sí está, que es a donde va la cámara. Si serían todas no se enciende
 * ninguna: es la lámina entera.
 */
export function loQueSeEnciende(pieza: IdPieza, { dibujadas, padres, seVeEn }: QueHay): readonly IdPieza[] {
  const candidatas = [pieza, ...(seVeEn === undefined ? [] : [seVeEn]), ...lasQueContienen(pieza, padres)];
  for (const cual of candidatas) {
    if (dibujadas.has(cual)) return [cual];
    const suyas = [...dibujadas].filter((una) => lasQueContienen(una, padres).includes(cual));
    if (suyas.length > 0) return suyas.length === dibujadas.size ? [] : suyas;
  }
  return [];
}
