import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { colocarArbol } from './arbol.ts';
import type { NodoDeArbol } from './arbol.ts';

const n = (id: string, ...hijos: readonly NodoDeArbol[]): NodoDeArbol => ({ id, texto: id, hijos });

describe('colocarArbol', () => {
  test('las hojas van a la misma distancia y cada padre en medio de sus hijos', () => {
    const { nodos, hojas, plantas } = colocarArbol([n('a', n('b', n('d'), n('e')), n('c'))]);
    expect([hojas, plantas]).toEqual([3, 3]);
    expect(
      nodos.map(({ nodo, x, nivel, renglon, padre }) => [nodo.id, x * 6, nivel, renglon, padre?.nodo.id]),
    ).toEqual([
      ['a', 3.5, 0, 0, undefined],
      ['b', 2, 1, 1, 'a'],
      ['d', 1, 2, 2, 'b'],
      ['e', 3, 2, 3, 'b'],
      ['c', 5, 1, 4, 'a'],
    ]);
  });

  test('varios árboles van uno al lado de otro', () => {
    const { nodos, hojas } = colocarArbol([n('a'), n('b')]);
    expect(hojas).toBe(2);
    expect(nodos.map(({ x }) => x)).toEqual([0.25, 0.75]);
  });

  test('sin nodos no hay nada que colocar', () => {
    expect(colocarArbol([])).toEqual({ nodos: [], hojas: 0, plantas: 0 });
  });

  const { arbol } = fc.letrec<{ arbol: NodoDeArbol }>((tie) => ({
    arbol: fc.record({
      id: fc.uuid(),
      texto: fc.constant('x'),
      hijos: fc.oneof({ maxDepth: 4 }, fc.constant([]), fc.array(tie('arbol'), { maxLength: 4 })),
    }),
  }));

  test('en cualquier árbol, dos de la misma planta no se pisan y nadie se sale', () => {
    fc.assert(
      fc.property(fc.array(arbol, { minLength: 1, maxLength: 3 }), (raices) => {
        const { nodos, hojas, plantas } = colocarArbol(raices);
        for (let planta = 0; planta < plantas; planta++) {
          const xs = nodos.filter(({ nivel }) => nivel === planta).map(({ x }) => x);
          for (const [i, x] of xs.slice(1).entries())
            expect(x - (xs[i] ?? 0)).toBeGreaterThanOrEqual(1 / hojas - 1e-9);
        }
        for (const { x, padre, nivel, renglon } of nodos) {
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(1);
          if (padre !== null) expect([nivel - padre.nivel, renglon > padre.renglon]).toEqual([1, true]);
        }
        expect(nodos.map(({ renglon }) => renglon)).toEqual(nodos.map((_, i) => i));
      }),
    );
  });
});
