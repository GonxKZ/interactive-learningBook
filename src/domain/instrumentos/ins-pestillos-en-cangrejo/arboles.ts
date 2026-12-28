/** Los tres árboles de esta mesa. El primero es el de `ordenes.py`. */
import { RAIZ } from './arbol.ts';
import type { Arbol, Pagina } from './arbol.ts';

const SIN_TOPE = 1000;
/** Las hojas de izquierda a derecha, cada una con la primera clave que ya no es suya. */
const hojas = (...todas: readonly (readonly [string, readonly number[], number])[]): readonly Pagina[] =>
  todas.map(([id, claves, hasta], i) => ({
    id,
    claves,
    hijos: null,
    hasta,
    derecha: todas[i + 1]?.[0] ?? null,
  }));
const nodo = (id: string, claves: readonly number[], hijos: readonly string[], hasta = SIN_TOPE): Pagina => ({
  id,
  claves,
  hijos,
  hasta,
  derecha: null,
});

export const DOS_PISOS: Arbol = {
  caben: 4,
  paginas: [nodo(RAIZ, [50], ['A', 'B']), ...hojas(['A', [10, 20, 30, 40], 50], ['B', [50, 60], SIN_TOPE])],
};

/** En el nodo de la izquierda cabe otra clave. La hoja donde cae la 35 está llena. */
export const ARRIBA_HAY_SITIO: Arbol = {
  caben: 2,
  paginas: [
    nodo(RAIZ, [50], ['A', 'B']),
    nodo('A', [20], ['C', 'D'], 50),
    nodo('B', [70], ['E', 'F']),
    ...hojas(['C', [10, 15], 20], ['D', [20, 40], 50], ['E', [50, 60], 70], ['F', [70, 80], SIN_TOPE]),
  ],
};

/** El de la izquierda está lleno, así que también se partirá él. */
export const ARRIBA_LLENO: Arbol = {
  caben: 2,
  paginas: [
    nodo(RAIZ, [50], ['A', 'B']),
    nodo('A', [20, 30], ['C', 'D', 'E'], 50),
    nodo('B', [70], ['F', 'G']),
    ...hojas(
      ['C', [10, 15], 20],
      ['D', [20, 25], 30],
      ['E', [30, 40], 50],
      ['F', [50, 60], 70],
      ['G', [70, 80], SIN_TOPE],
    ),
  ],
};
