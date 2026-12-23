/** Las curvas que unen una obra con la que vino a responderle, por fuera del tronco del mapa. */
import type { Punto } from './disposicion.ts';

export type Lado = 'izquierda' | 'derecha';

/** Cuánto se aparta una curva, en hojas. */
export interface Apertura {
  /** Aunque una dos años seguidos. */
  readonly minimo: number;
  /** Por cada fila que salta. */
  readonly porFila: number;
}

const DE_UNA_RESPUESTA: Apertura = { minimo: 3, porFila: 0.8 };

const corto = (valor: number): string => String(Number(valor.toFixed(2)));

/**
 * Una curva de `desde` a `hacia` que se abre hacia `lado` y nunca pasa de `medio` hojas del centro. Cuantos
 * más años salta, más se abre, y así las largas envuelven a las cortas.
 */
export function trazarArco(
  desde: Punto,
  hacia: Punto,
  lado: Lado,
  medio: number,
  { minimo, porFila }: Apertura = DE_UNA_RESPUESTA,
): string {
  const signo = lado === 'derecha' ? 1 : -1;
  const borde = Math.max(signo * desde.x, signo * hacia.x);
  const abertura = Math.min(medio, borde + minimo + porFila * Math.abs(hacia.y - desde.y));
  const x = corto(signo * abertura);
  return `M${corto(desde.x)} ${corto(desde.y)}C${x} ${corto(desde.y)} ${x} ${corto(hacia.y)} ${corto(hacia.x)} ${corto(hacia.y)}`;
}
