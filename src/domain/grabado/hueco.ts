/**
 * Cuánto hueco puede dejar una letra en el rayado sin pisar el borde de su pieza. En una tarjeta justa para su cifra, el
 * hueco entero borraría el contorno.
 */
import { punto } from '../montaje/algebra.ts';
import type { V3 } from '../montaje/montaje.ts';
import type { Cara, Letra } from './cuerpos.ts';
import { mas } from './geometria.ts';
import type { Punto } from './geometria.ts';

/** Lo que mide el hueco si no hay ningún borde cerca, de lado a lado del trazo y en cuerpos. */
export const HUECO = 0.42;
/** Lo que ocupa cada letra de ancho, en cuerpos. La de código es fija; la de interfaz, de media, algo más estrecha. */
const AVANCE = 0.516;
/** Lo que sube y lo que baja la letra desde la mitad de su renglón, en cuerpos. */
const SUBE = 0.34;
const BAJA = 0.3;
/** Lo que baja si algo cuelga del renglón. */
const CUELGA = 0.46;
const CON_RABO = /[gjpqyQç,;()[\]{}|_]/u;

const alSegmento = ([px, py]: Punto, [ax, ay]: Punto, [bx, by]: Punto): number => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
};

/** De un rectángulo a un segmento. Si se tocan, 0. */
function delRectangulo(
  [x0, y0, x1, y1]: readonly [number, number, number, number],
  a: Punto,
  b: Punto,
): number {
  // Por dónde entra y por dónde sale del rectángulo la recta que pasa por el segmento.
  let [entra, sale] = [0, 1];
  for (const [desde, hacia, menor, mayor] of [
    [a[0], b[0] - a[0], x0, x1],
    [a[1], b[1] - a[1], y0, y1],
  ] as const) {
    const [uno, otro] = [(menor - desde) / hacia, (mayor - desde) / hacia];
    if (hacia === 0) {
      if (desde < menor || desde > mayor) entra = Infinity;
    } else [entra, sale] = [Math.max(entra, Math.min(uno, otro)), Math.min(sale, Math.max(uno, otro))];
  }
  if (entra <= sale) return 0;
  const deFuera = ([x, y]: Punto): number =>
    Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
  const esquinas: readonly Punto[] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  return Math.min(deFuera(a), deFuera(b), ...esquinas.map((p) => alSegmento(p, a, b)));
}

/**
 * El ancho del trazo que hace de hueco, en cuerpos. `linea` es lo que ocupa el borde hacia dentro, también en cuerpos, y
 * `veces`, cuántas veces su tamaño se enseña la letra.
 */
export function huecoDe(letra: Letra, caras: readonly Cara[], linea: number, veces = 1): number {
  const { impreso, centro, derecha, abajo, normal } = letra;
  const [cuerpo2, medio] = [punto(derecha, derecha), (Array.from(impreso.texto).length * AVANCE) / 2];
  const baja = CON_RABO.test(impreso.texto) ? CUELGA : BAJA;
  /** Un punto de la cara, con la letra en el origen y su cuerpo como unidad. */
  const visto = (p: V3): Punto => {
    const desde = mas(p, centro, -1);
    return [punto(desde, derecha) / cuerpo2, punto(desde, abajo) / cuerpo2];
  };
  const bordes = caras
    .filter(
      (cara) =>
        punto(cara.normal, normal) > 0.999 &&
        Math.abs(punto(mas(cara.origen, centro, -1), normal)) < 1e-3 * Math.sqrt(cuerpo2),
    )
    .flatMap(
      ({ bordes: suyos, esquinas }) =>
        suyos ?? esquinas.map((a, i) => [a, esquinas[(i + 1) % esquinas.length] ?? a] as const),
    );
  const libre = Math.min(
    ...bordes.map(([a, b]) =>
      delRectangulo([-medio * veces, -SUBE * veces, medio * veces, baja * veces], visto(a), visto(b)),
    ),
  );
  return Math.min(HUECO, 2 * Math.max(0, libre - linea));
}
