/**
 * Dónde se pega la nota de una pieza. La figura no puede crecer, porque movería el texto que viene detrás, así que
 * la nota va encima. Tapa lo que menos falta hace y nunca, si hay sitio, la pieza de la que habla.
 */

/** De dónde a dónde llega algo, en píxeles contados desde el borde de arriba de la lámina. */
interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

export function sitioDeLaNota({
  alto,
  hoja,
  nota,
  pieza,
}: {
  /** Lo que mide la lámina entera, con su leyenda. */
  readonly alto: number;
  readonly hoja: Tramo;
  readonly nota: number;
  readonly pieza: Tramo;
}): number {
  const abajo = Math.max(0, alto - nota);
  if (abajo >= pieza.hasta) return abajo;
  // Pegada al borde de la hoja, para no tapar el título; más arriba, solo si hace falta.
  const arriba = Math.min(hoja.desde, Math.max(0, pieza.desde - nota));
  if (arriba + nota <= pieza.desde) return arriba;
  return pieza.desde > alto - pieza.hasta ? 0 : abajo;
}
