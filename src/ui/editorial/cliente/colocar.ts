/**
 * Dónde se abre una ficha. Es una cuenta pura, sin DOM, para poder comprobar con miles de casos que se
 * cumplen las tres reglas: la ficha nunca se sale de la ventana, nunca tapa la palabra que explica y
 * siempre tiene alto suficiente para leerse.
 *
 * Todas las medidas van en píxeles y en coordenadas de la ventana, como las da `getBoundingClientRect`.
 */

export interface Caja {
  readonly izquierda: number;
  readonly derecha: number;
  readonly arriba: number;
  readonly abajo: number;
}

export interface Entorno {
  readonly ventana: { readonly ancho: number; readonly alto: number };
  /** Lo que tapa una barra fija arriba. La ficha no se mete debajo. */
  readonly reservaArriba: number;
  /** Distancia mínima a los bordes de la ventana. */
  readonly margen: number;
  /** Distancia entre la palabra y la ficha. */
  readonly separacion: number;
  /** La columna de texto, si se conoce: a su derecha puede haber sitio para la ficha. */
  readonly columna: { readonly izquierda: number; readonly derecha: number } | null;
}

export interface Medidas {
  readonly anchoPreferido: number;
  /** Lo que mediría con todo su contenido a la vista. */
  readonly altoNatural: number;
  /** Por debajo de esto, mejor desplazar la página que abrir una rendija. */
  readonly altoMinimo: number;
}

export type Colocacion =
  | {
      readonly modo: 'al-margen' | 'debajo' | 'encima' | 'lateral';
      readonly x: number;
      readonly y: number;
      readonly ancho: number;
      /** La ficha no crece más allá; si su contenido no cabe, se desplaza por dentro. */
      readonly altoMaximo: number;
    }
  | { readonly modo: 'desplazar'; readonly delta: number };

const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(Math.max(valor, minimo), maximo);

/**
 * Sin `ancla` (la ficha se abrió desde otro sitio, sin palabra) va de lado. Con ella, al margen si hay
 * sitio a la derecha del texto; si no, debajo o encima, en el lado con más sitio. Si ninguno de los dos
 * llega al alto mínimo, pide desplazar la página `delta` píxeles y volver a preguntar con
 * `desplazar: false`.
 */
export function colocar(
  ancla: Caja | null,
  entorno: Entorno,
  medidas: Medidas,
  { desplazar = true }: { readonly desplazar?: boolean } = {},
): Colocacion {
  const { ventana, margen, separacion, columna } = entorno;
  const arriba = Math.max(margen, entorno.reservaArriba + margen);
  const abajo = ventana.alto - margen;
  const ancho = Math.max(0, Math.min(medidas.anchoPreferido, ventana.ancho - 2 * margen));
  const disponible = Math.max(0, abajo - arriba);

  if (ancla === null) {
    return { modo: 'lateral', x: ventana.ancho - margen - ancho, y: arriba, ancho, altoMaximo: disponible };
  }

  if (columna !== null && ventana.ancho - margen - (columna.derecha + separacion) >= ancho) {
    const alto = Math.min(medidas.altoNatural, disponible);
    const y = entre(ancla.arriba, arriba, abajo - alto);
    return { modo: 'al-margen', x: columna.derecha + separacion, y, ancho, altoMaximo: abajo - y };
  }

  const x = entre(ancla.izquierda, margen, ventana.ancho - margen - ancho);
  const techoDebajo = Math.max(ancla.abajo + separacion, arriba);
  const sueloEncima = Math.min(ancla.arriba - separacion, abajo);
  const espacioDebajo = abajo - techoDebajo;
  const espacioEncima = sueloEncima - arriba;
  const mayor = Math.max(espacioDebajo, espacioEncima);

  if (desplazar && mayor < medidas.altoMinimo && ancla.arriba > arriba) {
    return { modo: 'desplazar', delta: ancla.arriba - arriba };
  }
  if (espacioDebajo >= medidas.altoNatural || espacioDebajo >= espacioEncima) {
    return { modo: 'debajo', x, y: techoDebajo, ancho, altoMaximo: Math.max(0, espacioDebajo) };
  }
  // Encima, la ficha se apoya en la palabra: su alto se fija para que, si crece, crezca por dentro.
  const alto = Math.min(medidas.altoNatural, espacioEncima);
  return { modo: 'encima', x, y: sueloEncima - alto, ancho, altoMaximo: alto };
}
