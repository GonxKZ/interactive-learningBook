/** El trazo que une una casilla con aquella de la que ha venido. La unidad es el lado de una casilla. */
import type { Casilla } from '#dominio/instrumentos/ins-tabla-dinamica/problemas.ts';

type Sitio = Pick<Casilla, 'fila' | 'columna'>;

/** Lo que se deja libre alrededor de cada número, contado desde el centro. */
const HUECO = 0.34;

const en = (x: number, y: number): string => `${Number(x.toFixed(3))} ${Number(y.toFixed(3))}`;

/** Si va a otra fila saltándose columnas. */
export const cruza = (de: Sitio, a: Sitio): boolean =>
  de.fila !== a.fila && Math.abs(a.columna - de.columna) > 1;

export function trazo(de: Sitio, a: Sitio): string {
  const [x, y] = [de.columna + 0.5, de.fila + 0.5];
  const [dx, dy] = [a.columna - de.columna, a.fila - de.fila];
  // En una sola fila, un arco por debajo de los números. Cuanto más lejos, más hondo.
  if (dy === 0 && de.fila === 0 && a.fila === 0 && dx > 0) {
    return `M${en(x, y + HUECO)}Q${en(x + dx / 2, y + HUECO + 0.3 + 0.25 * dx)} ${en(x + dx, y + HUECO)}`;
  }
  // A la fila de abajo, por la raya que las separa si no son vecinas.
  if (cruza(de, a)) return `M${en(x, y + HUECO)}L${en(x + dx, y + dy - HUECO)}`;
  return `M${en(x + dx * HUECO, y + dy * HUECO)}L${en(x + dx * (1 - HUECO), y + dy * (1 - HUECO))}`;
}
