/**
 * Geometría del dibujo, en las unidades de la lámina.
 *
 * El trazado de relaciones, la colocación de rótulos y la navegación con el teclado razonan sobre lo
 * mismo: cajas alineadas con los ejes. Que dos cajas se toquen por un borde no es un choque; que una
 * línea corra pegada a un rótulo, tampoco. Lo que se prohíbe siempre es entrar en el interior.
 */

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Rectángulo alineado con los ejes: esquina superior izquierda y medidas. */
export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export const derechaDe = (caja: Caja): number => caja.x + caja.ancho;
export const bajoDe = (caja: Caja): number => caja.y + caja.alto;

export function centro(caja: Caja): Punto {
  return { x: caja.x + caja.ancho / 2, y: caja.y + caja.alto / 2 };
}

/** La caja crecida `margen` por cada lado. Con un margen negativo encoge, sin pasar de cero. */
export function ampliar(caja: Caja, margen: number): Caja {
  const ancho = Math.max(0, caja.ancho + 2 * margen);
  const alto = Math.max(0, caja.alto + 2 * margen);
  return { x: centro(caja).x - ancho / 2, y: centro(caja).y - alto / 2, ancho, alto };
}

const tieneArea = (caja: Caja): boolean => caja.ancho > 0 && caja.alto > 0;

/** Comparten interior. Tocarse por un borde o una esquina no cuenta, y una caja sin área no tiene interior. */
export function seSolapan(a: Caja, b: Caja): boolean {
  return (
    tieneArea(a) &&
    tieneArea(b) &&
    a.x < derechaDe(b) &&
    b.x < derechaDe(a) &&
    a.y < bajoDe(b) &&
    b.y < bajoDe(a)
  );
}

/** `fuera` abarca entera a `dentro`; pueden compartir borde. */
export function contiene(fuera: Caja, dentro: Caja): boolean {
  return (
    fuera.x <= dentro.x &&
    fuera.y <= dentro.y &&
    derechaDe(dentro) <= derechaDe(fuera) &&
    bajoDe(dentro) <= bajoDe(fuera)
  );
}

/** La menor caja que abarca a todas; `null` si no hay ninguna. */
export function envolvente(cajas: readonly Caja[]): Caja | null {
  if (cajas.length === 0) return null;
  const x = Math.min(...cajas.map((caja) => caja.x));
  const y = Math.min(...cajas.map((caja) => caja.y));
  const derecha = Math.max(...cajas.map(derechaDe));
  const abajo = Math.max(...cajas.map(bajoDe));
  return { x, y, ancho: derecha - x, alto: abajo - y };
}

export function puntoDentro(punto: Punto, caja: Caja, borde: 'con-borde' | 'sin-borde'): boolean {
  if (borde === 'con-borde') {
    return punto.x >= caja.x && punto.x <= derechaDe(caja) && punto.y >= caja.y && punto.y <= bajoDe(caja);
  }
  return punto.x > caja.x && punto.x < derechaDe(caja) && punto.y > caja.y && punto.y < bajoDe(caja);
}

/**
 * Un segmento horizontal o vertical entra en el interior de la caja. Correr por su borde no cuenta:
 * una línea a la distancia justa de un rótulo no lo tapa.
 */
export function cruzaElInterior(a: Punto, b: Punto, caja: Caja): boolean {
  const izquierda = Math.min(a.x, b.x);
  const arriba = Math.min(a.y, b.y);
  const tramo = { x: izquierda, y: arriba, ancho: Math.abs(a.x - b.x), alto: Math.abs(a.y - b.y) };
  if (tramo.alto === 0) {
    return (
      tramo.y > caja.y && tramo.y < bajoDe(caja) && izquierda < derechaDe(caja) && derechaDe(tramo) > caja.x
    );
  }
  return tramo.x > caja.x && tramo.x < derechaDe(caja) && arriba < bajoDe(caja) && bajoDe(tramo) > caja.y;
}

/** Distancia de Manhattan hasta el punto más cercano de la caja; cero si está dentro o en el borde. */
export function distanciaACaja(punto: Punto, caja: Caja): number {
  const dx = Math.max(caja.x - punto.x, 0, punto.x - derechaDe(caja));
  const dy = Math.max(caja.y - punto.y, 0, punto.y - bajoDe(caja));
  return dx + dy;
}

/** Distancia en línea recta desde un punto hasta lo más cercano de una línea quebrada. Sin puntos, infinita. */
export function distanciaALinea(punto: Punto, linea: readonly Punto[]): number {
  const distancias = linea.map((b, i) => {
    const a = linea[i - 1] ?? b;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const cuanto = ((punto.x - a.x) * dx + (punto.y - a.y) * dy) / (dx * dx + dy * dy || 1);
    const t = Math.min(1, Math.max(0, cuanto));
    return Math.hypot(punto.x - a.x - t * dx, punto.y - a.y - t * dy);
  });
  return Math.min(...distancias);
}

/**
 * Un segmento con cualquier inclinación entra en el interior de la caja. Tocar una esquina o correr
 * por un borde no cuenta. Se recorta el segmento contra la caja (Liang y Barsky) y se mira si el punto
 * medio del trozo recortado está dentro. Si el recorte queda vacío, ese punto medio cae en la recta
 * pero fuera de la caja, así que no hace falta tratarlo aparte; tampoco un segmento paralelo a un lado
 * y por fuera de él.
 */
export function segmentoCruzaCaja(a: Punto, b: Punto, caja: Caja): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let entrada = 0;
  let salida = 1;
  const limites: readonly (readonly [number, number])[] = [
    [-dx, a.x - caja.x],
    [dx, derechaDe(caja) - a.x],
    [-dy, a.y - caja.y],
    [dy, bajoDe(caja) - a.y],
  ];
  for (const [p, q] of limites) {
    if (p < 0) entrada = Math.max(entrada, q / p);
    if (p > 0) salida = Math.min(salida, q / p);
  }
  const medio = (entrada + salida) / 2;
  return puntoDentro({ x: a.x + dx * medio, y: a.y + dy * medio }, caja, 'sin-borde');
}
