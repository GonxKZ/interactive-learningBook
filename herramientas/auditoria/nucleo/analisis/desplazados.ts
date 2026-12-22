/**
 * Con qué puede chocar lo que está dentro de algo que se desplaza.
 *
 * Dos cosas que se desplazan juntas no cambian de sitio entre sí: se comparan enteras, aunque ahora no se
 * vean. Con lo de fuera solo choca lo que asoma. Lo demás ha quedado detrás del borde del contenedor, y sus
 * coordenadas caen encima de lo que haya al lado sin que nadie lo vea ahí.
 */
import { interseccion } from '../caja.ts';
import type { Caja } from '../caja.ts';
import type { Desplazable } from '../instantanea.ts';

interface Situado {
  readonly desplazables: readonly Desplazable[];
}

/** La parte de una caja de `uno` que se ve desde donde está `otro`, o `null` si no asoma. */
export function loQueAsoma(caja: Caja, uno: Situado, otro: Situado): Caja | null {
  const comunes = new Set(otro.desplazables.map(({ elemento }) => elemento));
  return uno.desplazables
    .filter(({ elemento }) => !comunes.has(elemento))
    .reduce<Caja | null>(
      (queda, { caja: zona }) => (queda === null ? null : interseccion(queda, zona)),
      caja,
    );
}
