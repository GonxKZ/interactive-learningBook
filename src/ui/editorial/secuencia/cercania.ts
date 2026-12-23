/** A qué distancia queda un dedo de lo que hay dibujado. Donde se juntan dos flechas, se ha tocado la más cercana. */
export interface Punto {
  readonly x: number;
  readonly y: number;
}

export function lejosDelSegmento({ x, y }: Punto, desde: Punto, hasta: Punto): number {
  const [ancho, alto] = [hasta.x - desde.x, hasta.y - desde.y];
  const largo = ancho ** 2 + alto ** 2;
  const andado = largo === 0 ? 0 : ((x - desde.x) * ancho + (y - desde.y) * alto) / largo;
  const parte = Math.min(1, Math.max(0, andado));
  return Math.hypot(desde.x + ancho * parte - x, desde.y + alto * parte - y);
}

export const lejosDeLaCaja = (
  { x, y }: Punto,
  { left, right, top, bottom }: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>,
): number => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
