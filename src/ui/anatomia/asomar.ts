import type { Caja } from '#dominio/anatomia/geometria.ts';
import { cajaDeElemento } from './caja-de-elemento.ts';

/** Píxeles entre la pieza y el borde de lo que se ve. */
const AIRE = 8;
/** Cuánto del texto de una pieza tiene que verse para poder empezar a leerlo. */
const PRIMERAS_LINEAS = 160;

/**
 * Cuánto hay que correr algo que va de `de` a `a` para que quede entre `desde` y `hasta`. Lo justo, y si no cabe se
 * ve su comienzo, que es donde está su nombre.
 */
function loQueFalta(de: number, a: number, desde: number, hasta: number): number {
  const falta = de - AIRE - desde;
  return falta < 0 ? falta : Math.min(Math.max(0, a - hasta), falta);
}

const comoSeMueve = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/**
 * Desplaza la página lo justo para que se vea la pieza y el comienzo de su texto. Si no caben los dos, se
 * ve el comienzo de la pieza, que es donde está su nombre.
 */
export function asomar(pieza: Caja, texto?: Caja): void {
  const abajo = Math.max(pieza.y + pieza.alto + AIRE, (texto?.y ?? 0) + PRIMERAS_LINEAS);
  const top = loQueFalta(pieza.y, abajo, 0, innerHeight);
  if (Math.abs(top) >= 1) scrollBy({ top, behavior: comoSeMueve() });
}

/** Desliza el dibujo dentro de su marco para que la pieza se vea entera de lado a lado. */
export function deslizar(pieza: Caja, sitio: HTMLElement): void {
  const desde = cajaDeElemento(sitio).x + sitio.clientLeft;
  const falta = loQueFalta(pieza.x, pieza.x + pieza.ancho + AIRE, desde, desde + sitio.clientWidth);
  // También si no falta nada: así se queda donde está, aunque el dibujo viniera deslizándose hacia otro sitio.
  sitio.scrollTo({ left: sitio.scrollLeft + falta, behavior: comoSeMueve() });
}
