/**
 * Dónde se pone la nota de una obra para no tapar lo que se acaba de encender con ella.
 *
 * Lo normal es encima, centrada. Pero de la obra elegida sale un hilo, casi siempre hacia arriba y hacia
 * abajo, y en un teléfono la nota ocupa el mapa de lado a lado. Se prueban los sitios de alrededor, también a
 * los lados con la nota más estrecha, y se queda el que menos hilo tapa. Si empatan, el primero.
 */
import type { Punto } from './disposicion.ts';

export interface Lienzo {
  readonly izquierda: number;
  readonly derecha: number;
  readonly arriba: number;
  readonly abajo: number;
}

export interface OrdenDeColocar {
  /** El centro de la obra. */
  readonly punto: Punto;
  /** Puntos que no conviene tapar: el hilo, muestreado, y los rótulos de sus años. */
  readonly evitar: readonly Punto[];
  /** Lo que se ve del mapa. */
  readonly lienzo: Lienzo;
  /** El ancho normal de la nota, y el menor con el que se lee. */
  readonly ancho: number;
  readonly minimo: number;
  /** Lo que se separa de la obra. */
  readonly aire: number;
  /** Lo que mide de alto con un ancho. */
  readonly alto: (ancho: number) => number;
}

export interface SitioDeLaNota extends Punto {
  readonly ancho: number;
}

export function sitioDeLaNota(orden: OrdenDeColocar): SitioDeLaNota {
  const { punto, evitar, lienzo, minimo, aire, alto } = orden;
  const ancho = Math.min(orden.ancho, lienzo.derecha - lienzo.izquierda);
  const centrada = Math.max(lienzo.izquierda, Math.min(lienzo.derecha - ancho, punto.x - ancho / 2));
  const encima: SitioDeLaNota = { x: centrada, y: punto.y - aire - alto(ancho), ancho };

  const aUnLado = (hueco: number, desde: (suyo: number) => number): readonly SitioDeLaNota[] => {
    const suyo = Math.min(ancho, hueco);
    if (suyo < minimo) return [];
    const mide = alto(suyo);
    return [punto.y - mide, punto.y, punto.y - mide / 2].map((y) => ({ x: desde(suyo), y, ancho: suyo }));
  };
  const sitios = [
    encima,
    { ...encima, y: punto.y + aire },
    ...aUnLado(punto.x - aire - lienzo.izquierda, (suyo) => punto.x - aire - suyo),
    ...aUnLado(lienzo.derecha - punto.x - aire, () => punto.x + aire),
  ];

  let mejor = encima;
  let menos = Infinity;
  for (const sitio of sitios) {
    const abajo = sitio.y + alto(sitio.ancho);
    if (sitio.y < lienzo.arriba || abajo > lienzo.abajo) continue;
    const tapa = evitar.filter(
      ({ x, y }) => x >= sitio.x && x <= sitio.x + sitio.ancho && y >= sitio.y && y <= abajo,
    ).length;
    if (tapa >= menos) continue;
    mejor = sitio;
    menos = tapa;
  }
  return mejor;
}
