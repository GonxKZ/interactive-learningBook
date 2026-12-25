/** La perspectiva de un rectángulo plano: la transformación de la hoja que lo deja sobre cuatro puntos de la pantalla. */
export type Punto = readonly [x: number, y: number];
/** Desde la esquina de arriba a la izquierda, en el sentido de las agujas del reloj. */
export type Cuatro = readonly [Punto, Punto, Punto, Punto];

/** Los dieciséis números de `matrix3d`, para un elemento de esa medida con el origen en su primera esquina. */
export function homografia([ancho, alto]: Punto, [a, b, c, d]: Cuatro): readonly number[] {
  const [bx, by] = [b[0] - c[0], b[1] - c[1]];
  const [dx, dy] = [d[0] - c[0], d[1] - c[1]];
  // Lo que le falta para ser un paralelogramo: es lo que pone la perspectiva.
  const [sx, sy] = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]];
  const area = bx * dy - dx * by;
  const g = (sx * dy - dx * sy) / area;
  const h = (bx * sy - sx * by) / area;
  const columna = (hasta: Punto, lejos: number, mide: number): readonly number[] => [
    (hasta[0] - a[0] + lejos * hasta[0]) / mide,
    (hasta[1] - a[1] + lejos * hasta[1]) / mide,
    0,
    lejos / mide,
  ];
  return [...columna(b, g, ancho), ...columna(d, h, alto), 0, 0, 1, 0, a[0], a[1], 0, 1];
}
