/**
 * Dónde se pega la nota de una pieza. La figura no puede crecer, porque movería el texto que viene detrás, así que
 * la nota va encima. Tapa lo que menos falta hace y nunca, si hay sitio, la pieza de la que habla.
 */

/** De dónde a dónde llega algo, en píxeles contados desde el borde de arriba de la lámina. */
interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Encima de la lámina: en un teléfono o a media página. */
export function sitioDeLaNota({
  alto,
  aLaVista,
  hoja,
  nota,
  pieza,
}: {
  /** Lo que mide la lámina entera, con su leyenda. */
  readonly alto: number;
  /** El trozo de lámina que hay en la pantalla: la nota tiene que salir donde está mirando quien ha tocado. */
  readonly aLaVista: Tramo;
  readonly hoja: Tramo;
  readonly nota: number;
  readonly pieza: Tramo;
}): number {
  const abajo = Math.max(0, Math.min(alto, aLaVista.hasta) - nota);
  if (abajo >= pieza.hasta) return abajo;
  // Pegada al borde de la hoja, para no tapar el título; más arriba, solo si hace falta.
  const arriba = Math.min(Math.max(hoja.desde, aLaVista.desde), Math.max(0, pieza.desde - nota));
  if (arriba + nota <= pieza.desde) return arriba;
  // En la pantalla no cabe sin taparla: asoma por debajo, y se ve entera al desplazar la página.
  if (pieza.hasta + nota <= alto) return pieza.hasta;
  return pieza.desde > alto - pieza.hasta ? 0 : Math.max(0, alto - nota);
}

/** A doble página, en la columna de lo que se lee. Lo que no puede tapar es la rueda, que es con lo que se para. */
export function sitioAlMargen({
  alto,
  nota,
  rueda,
}: {
  readonly alto: number;
  readonly nota: number;
  readonly rueda: Tramo;
}): number {
  if (rueda.hasta + nota <= alto) return alto - nota;
  return Math.max(0, rueda.desde - nota);
}
