/** Dónde va cada cosa en el dibujo de la caja y de su hoja. Las dos tienen las mismas columnas. */
import { estaDentro } from '#dominio/instrumentos/ins-particulas-en-papel/caja.ts';
import type { Particula } from '#dominio/instrumentos/ins-particulas-en-papel/caja.ts';

/** Las filas que se ven a la vez, si caben. Las demás están en la misma hoja, y se llega a ellas desplazándola. */
const FILAS = 10;

/**
 * Cuántas filas se ven y cuántas se dejan en blanco debajo de la del instante `t`. Las que se ven son siempre las
 * mismas, para que la hoja no cambie de alto, y mientras quede historia hay una en blanco para la siguiente.
 */
export function filasDeLaHoja(
  t: number,
  pasos: number,
): { readonly visibles: number; readonly enBlanco: number } {
  const visibles = Math.min(FILAS, pasos + 1);
  return { visibles, enBlanco: Math.max(visibles - (t + 1), pasos < FILAS ? 0 : 1) };
}

/** Las que están con ella en su casilla. Las que se han salido van a la repisa, y ahí cada una tiene su sitio. */
const conElla = (particulas: readonly Particula[], una: Particula, ancho: number): readonly Particula[] =>
  estaDentro(una.x, ancho) ? particulas.filter(({ x }) => x === una.x) : [una];

/** A qué altura se dibuja cuando comparte casilla: la primera, en el suelo, y las demás, encima. */
export const nivelDe = (particulas: readonly Particula[], una: Particula, ancho: number): number =>
  conElla(particulas, una, ancho).findIndex(({ nombre }) => nombre === una.nombre);

export const cuantasJuntas = (particulas: readonly Particula[], una: Particula, ancho: number): number =>
  conElla(particulas, una, ancho).length;

/**
 * La columna en la que se dibuja, contando desde 1. En la repisa, las que se han salido por la izquierda se ponen en
 * fila desde ese lado, y las otras, desde el contrario.
 */
export function columnaDe(particulas: readonly Particula[], una: Particula, ancho: number): number {
  if (estaDentro(una.x, ancho)) return una.x + 1;
  const porLaIzquierda = una.x < 0;
  const puesto = particulas
    .filter(({ x }) => !estaDentro(x, ancho) && x < 0 === porLaIzquierda)
    .findIndex(({ nombre }) => nombre === una.nombre);
  return porLaIzquierda ? 1 + puesto : ancho - puesto;
}

/** La casilla de al lado. Una que se ha salido de la caja vuelve a la última. */
export const alLado = (x: number, lado: 1 | -1, casillas: number): number =>
  Math.min(casillas - 1, Math.max(0, x + lado));

/** La casilla que hay en ese punto de la pantalla. Más allá de la pared cuenta la última. */
export const casillaBajo = (x: number, izquierda: number, ancho: number, casillas: number): number =>
  Math.min(casillas - 1, Math.max(0, Math.floor((x - izquierda) / ancho)));

/**
 * El camino de una partícula de una fila a la siguiente, como `d` de un trazo: una unidad por columna y otra de fila a
 * fila. A la pared llega cuando ha andado media casilla. Si rebota, desde ahí vuelve, y si no hay pared, ahí se sale y
 * se acaba el dibujo. De una que ya estaba fuera no hay camino.
 */
export function camino(antes: Particula, despues: Particula, ancho: number): string | null {
  if (!estaDentro(antes.x, ancho)) return null;
  const sale = `M${antes.x + 0.5} 0`;
  const borde = antes.x + 0.5 + antes.v / 2;
  if (!estaDentro(despues.x, ancho)) return `${sale}L${borde} 0.5`;
  return `${sale}${antes.v === despues.v ? '' : `L${borde} 0.25`}L${despues.x + 0.5} 1`;
}
