/** Dónde va cada cosa en el dibujo de la caja y de su hoja. Las dos tienen las mismas columnas. */
import type { Particula } from '#dominio/instrumentos/ins-particulas-en-papel/caja.ts';

/** Las filas que caben en una hoja. */
const FILAS = 10;

/**
 * Qué filas se ven en el instante `t` y cuántas quedan en blanco. Una historia que no cabe entera se escribe
 * en varias hojas, y en cada una queda un renglón para la fila siguiente.
 */
export function filasALaVista(
  t: number,
  pasos: number,
): { readonly primera: number; readonly enBlanco: number } {
  const caben = Math.min(FILAS, pasos + 1);
  const seEscriben = pasos < FILAS ? caben : caben - 1;
  const primera = Math.floor(t / seEscriben) * seEscriben;
  return { primera, enBlanco: caben - 1 - (t - primera) };
}

/** La columna de una casilla, contando desde 1 y con `margen` columnas fuera de la caja a cada lado. */
export const columnaDe = (x: number, ancho: number, margen: number): number =>
  Math.min(ancho + 2 * margen, Math.max(1, x + 1 + margen));

/** Las que se dibujan en su misma columna. Fuera de la caja hay una sola, y ahí se juntan las que van a sitios distintos. */
const conElla = (
  particulas: readonly Particula[],
  { x }: Particula,
  ancho: number,
  margen: number,
): readonly Particula[] => {
  const columna = columnaDe(x, ancho, margen);
  return particulas.filter((otra) => columnaDe(otra.x, ancho, margen) === columna);
};

/** A qué altura se dibuja cuando comparte columna: la primera, en el suelo, y las demás, encima. */
export const nivelDe = (
  particulas: readonly Particula[],
  una: Particula,
  ancho: number,
  margen: number,
): number => conElla(particulas, una, ancho, margen).findIndex(({ nombre }) => nombre === una.nombre);

export const cuantasJuntas = (
  particulas: readonly Particula[],
  una: Particula,
  ancho: number,
  margen: number,
): number => conElla(particulas, una, ancho, margen).length;

/** La casilla de al lado. Una que se ha salido de la caja vuelve a la última. */
export const alLado = (x: number, lado: 1 | -1, casillas: number): number =>
  Math.min(casillas - 1, Math.max(0, x + lado));

/** La casilla que hay en ese punto de la pantalla. Más allá de la pared cuenta la última. */
export const casillaBajo = (x: number, izquierda: number, ancho: number, casillas: number): number =>
  Math.min(casillas - 1, Math.max(0, Math.floor((x - izquierda) / ancho)));

/**
 * El camino de una partícula de una fila a la siguiente, como `d` de un trazo: una unidad por columna y otra
 * de fila a fila. Si rebota, a la pared llega cuando ha andado media casilla de las dos que anda.
 */
export function camino(antes: Particula, despues: Particula, ancho: number, margen: number): string {
  const centro = ({ x }: Particula): number => columnaDe(x, ancho, margen) - 0.5;
  const pared = `L${centro(antes) + antes.v / 2} 0.25`;
  return `M${centro(antes)} 0${antes.v === despues.v ? '' : pared}L${centro(despues)} 1`;
}
