/** Dónde está leyendo el lector, según lo que se ve en su ventana. */

export interface Titular {
  readonly id: string;
  /** Distancia de su borde de arriba al borde de arriba de la ventana. Negativa si ya ha pasado. */
  readonly arriba: number;
}

/**
 * El apartado del último titular que ha pasado la línea de lectura, a `linea` píxeles del borde de
 * arriba. `null` antes del primero. Los titulares van en el orden de la página.
 */
export function apartadoDelante(titulares: readonly Titular[], linea: number): string | null {
  return titulares.findLast(({ arriba }) => arriba <= linea)?.id ?? null;
}
