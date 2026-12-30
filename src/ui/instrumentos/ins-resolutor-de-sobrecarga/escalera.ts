/**
 * Dónde va cada ficha en la escalera. En cada argumento hay cinco escalones, y arriba está el que no pide nada. Todo va en
 * tantos por ciento, y así vale para cualquier ancho.
 */
import type { Rango } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/programa.ts';

export const ESCALONES: readonly Rango[] = ['exacta', 'promocion', 'conversion', 'constructor', 'puntos'];

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface Reparto {
  readonly argumentos: number;
  /** Cuántas funciones suben. Cada una tiene su carril, y no se cambia. */
  readonly carriles: number;
}

const ALTO = 100 / ESCALONES.length;
/** Con más fichas en el ancho, dos seguidas del mismo escalón se pisarían. */
const CABEN = 8;

export function sitioDe(
  {
    rango,
    argumento,
    carril,
  }: { readonly rango: Rango; readonly argumento: number; readonly carril: number },
  { argumentos, carriles }: Reparto,
): Punto {
  const x = (100 * (argumento + (carril + 0.5) / carriles)) / argumentos;
  // Lo justo para que dos hilos del mismo escalón no vayan uno encima de otro.
  const separa =
    argumentos * carriles > CABEN
      ? (carril % 2 === 0 ? -1 : 1) * 0.22 * ALTO
      : (carril - (carriles - 1) / 2) * 0.09 * ALTO;
  return { x, y: (ESCALONES.indexOf(rango) + 0.5) * ALTO + separa };
}

/** De una ficha a la siguiente, saliendo y entrando en horizontal. */
export function hiloDe([primera, ...siguen]: readonly Punto[]): string {
  if (primera === undefined) return '';
  let [camino, antes] = [`M${primera.x} ${primera.y}`, primera];
  for (const punto of siguen) {
    const medio = (antes.x + punto.x) / 2;
    camino += `C${medio} ${antes.y} ${medio} ${punto.y} ${punto.x} ${punto.y}`;
    antes = punto;
  }
  return camino;
}
