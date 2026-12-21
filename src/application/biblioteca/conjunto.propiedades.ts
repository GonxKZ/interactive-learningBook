import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  conjuntoCon,
  cruzar,
  cuantos,
  cuantosEnComun,
  cuantosEnComunSin,
  cubiertas,
  interseccion,
  lleno,
  posicionesDe,
  sin,
  union,
} from './conjunto.ts';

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

  const variosSubconjuntos = fc.integer({ min: 0, max: 200 }).chain((tamano) =>
    fc.tuple(
      fc.constant(tamano),
      fc.array(fc.array(fc.nat(Math.max(0, tamano - 1)), { maxLength: tamano === 0 ? 0 : 80 }), {
        maxLength: 5,
      }),
    ),
  );

  test.prop([variosSubconjuntos])('contar en común es contar la intersección', ([tamano, listas]) => {
    const de = (indice: number) => conjuntoCon(tamano, listas[indice] ?? []);
    const [a, b, c] = [de(0), de(1), de(2)];
    expect(cuantosEnComun(a, b)).toBe(cuantos(interseccion(a, b)));
    expect(cuantosEnComunSin(a, b, c)).toBe(cuantos(sin(interseccion(a, b), c)));
  });

  test.prop([variosSubconjuntos])(
    'cruzar y cubrir se comportan como sus definiciones',
    ([tamano, listas]) => {
      const conjuntos = listas.map((lista) => conjuntoCon(tamano, lista));
      const veces = (p: number) => listas.filter((lista) => lista.includes(p)).length;
      const todas = Array.from({ length: tamano }, (_, p) => p);
      expect(posicionesDe(cruzar(conjuntos, tamano))).toEqual(
        todas.filter((p) => veces(p) === listas.length),
      );
      const { alMenosUna, alMenosDos } = cubiertas(conjuntos, tamano);
      expect(posicionesDe(alMenosUna)).toEqual(todas.filter((p) => veces(p) >= 1));
      expect(posicionesDe(alMenosDos)).toEqual(todas.filter((p) => veces(p) >= 2));
    },
  );
});
