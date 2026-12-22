import type { Caja } from '#dominio/anatomia/geometria.ts';

/** Píxeles entre la pieza y el borde de la ventana. */
const AIRE = 8;
/** Cuánto del texto de una pieza tiene que verse para poder empezar a leerlo. */
const PRIMERAS_LINEAS = 160;

/**
 * Desplaza la página lo justo para que se vea la pieza y el comienzo de su texto. Si no caben los dos, se
 * ve el comienzo de la pieza, que es donde está su nombre.
 */
export function asomar(pieza: Caja, texto?: Caja): void {
  const abajo = Math.max(pieza.y + pieza.alto + AIRE, (texto?.y ?? 0) + PRIMERAS_LINEAS);
  const falta = pieza.y - AIRE;
  const top = falta < 0 ? falta : Math.min(Math.max(0, abajo - innerHeight), falta);
  const deGolpe = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (Math.abs(top) >= 1) scrollBy({ top, behavior: deGolpe ? 'auto' : 'smooth' });
}
