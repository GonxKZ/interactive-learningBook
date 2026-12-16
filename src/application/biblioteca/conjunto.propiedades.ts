import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { conjuntoCon, cuantos, interseccion, lleno, posicionesDe, sin, union } from './conjunto.ts';

/** Un tamaño y dos subconjuntos suyos, como listas con repeticiones y en cualquier orden. */
const dosSubconjuntos = fc.integer({ min: 0, max: 300 }).chain((tamano) => {
  const posiciones = tamano === 0 ? fc.constant([]) : fc.array(fc.nat(tamano - 1), { maxLength: 120 });
  return fc.tuple(fc.constant(tamano), posiciones, posiciones);
});

const ordenadas = (posiciones: Iterable<number>): readonly number[] =>
  [...new Set(posiciones)].sort((x, y) => x - y);

describe('leyes de los conjuntos de posiciones', () => {
  test.prop([dosSubconjuntos])('se comportan como un Set de JavaScript', ([tamano, a, b]) => {
    const enA = new Set(a);
    const enB = new Set(b);
    const conjuntoA = conjuntoCon(tamano, a);
    const conjuntoB = conjuntoCon(tamano, b);

    expect(posicionesDe(conjuntoA)).toEqual(ordenadas(a));
    expect(cuantos(conjuntoA)).toBe(enA.size);
    expect(posicionesDe(interseccion(conjuntoA, conjuntoB))).toEqual(ordenadas(a.filter((x) => enB.has(x))));
    expect(posicionesDe(union(conjuntoA, conjuntoB))).toEqual(ordenadas([...a, ...b]));
    expect(posicionesDe(sin(conjuntoA, conjuntoB))).toEqual(ordenadas(a.filter((x) => !enB.has(x))));
  });

  test.prop([dosSubconjuntos])('lleno es el universo: restar de él es complementar', ([tamano, a]) => {
    const resto = sin(lleno(tamano), conjuntoCon(tamano, a));
    expect(cuantos(resto)).toBe(tamano - new Set(a).size);
    expect(posicionesDe(union(resto, conjuntoCon(tamano, a)))).toEqual(
      Array.from({ length: tamano }, (_, i) => i),
    );
  });
});
