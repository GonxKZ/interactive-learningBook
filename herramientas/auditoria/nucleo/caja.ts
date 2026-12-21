/**
 * Rectángulos en píxeles CSS. Casi todos los defectos visuales son geometría: dos cajas que se cruzan,
 * una que se sale de otra, una que no cabe en la ventana.
 */

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Lo que una caja sobresale de otra por cada lado, en píxeles; cero si no sobresale. */
export interface Exceso {
  readonly izquierda: number;
  readonly derecha: number;
  readonly arriba: number;
  readonly abajo: number;
}

const derecha = (caja: Caja): number => caja.x + caja.ancho;
const abajo = (caja: Caja): number => caja.y + caja.alto;

export function area(caja: Caja): number {
  return caja.ancho * caja.alto;
}

/** Zona común de dos cajas, o `null` si no comparten superficie (tocarse por un borde no cuenta). */
export function interseccion(a: Caja, b: Caja): Caja | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const ancho = Math.min(derecha(a), derecha(b)) - x;
  const alto = Math.min(abajo(a), abajo(b)) - y;
  return ancho > 0 && alto > 0 ? { x, y, ancho, alto } : null;
}

/** Si `interior` cabe en `exterior`, dejando que se salga como mucho `tolerancia` píxeles por lado. */
export function contiene(exterior: Caja, interior: Caja, tolerancia = 0): boolean {
  const { izquierda, derecha: porLaDerecha, arriba, abajo: porAbajo } = sobresale(interior, exterior);
  return Math.max(izquierda, porLaDerecha, arriba, porAbajo) <= tolerancia;
}

export function sobresale(interior: Caja, exterior: Caja): Exceso {
  return {
    izquierda: Math.max(0, exterior.x - interior.x),
    derecha: Math.max(0, derecha(interior) - derecha(exterior)),
    arriba: Math.max(0, exterior.y - interior.y),
    abajo: Math.max(0, abajo(interior) - abajo(exterior)),
  };
}

export function union(cajas: readonly Caja[]): Caja | null {
  if (cajas.length === 0) return null;
  const x = Math.min(...cajas.map((caja) => caja.x));
  const y = Math.min(...cajas.map((caja) => caja.y));
  return {
    x,
    y,
    ancho: Math.max(...cajas.map(derecha)) - x,
    alto: Math.max(...cajas.map(abajo)) - y,
  };
}

export function ampliar(caja: Caja, margen: number): Caja {
  return {
    x: caja.x - margen,
    y: caja.y - margen,
    ancho: caja.ancho + 2 * margen,
    alto: caja.alto + 2 * margen,
  };
}
