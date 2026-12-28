import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { enTrozos, pesar } from './trozos.ts';
import type { MomentoColocado } from './trozos.ts';

const de = (...historias: readonly string[]) => historias.map((historia) => ({ historia }));

describe('repartir los momentos en páginas', () => {
  it('una historia va entera en la suya, y caben varias si no pasan del límite', () => {
    expect(enTrozos(de('a', 'a', 'b', 'b', 'c'), 4)).toEqual([[0, 1, 2, 3], [4]]);
  });

  it('una más larga que el límite va sola', () => {
    expect(enTrozos(de('a', 'b', 'b', 'b', 'b', 'c'), 3)).toEqual([[0], [1, 2, 3, 4], [5]]);
  });

  it('sin momentos no hay ninguna', () => {
    expect(enTrozos([], 3)).toEqual([]);
  });

  test.prop([
    fc.array(fc.tuple(fc.constantFrom('a', 'b', 'c', 'd'), fc.integer({ min: 1, max: 9 })), {
      maxLength: 12,
    }),
    fc.integer({ min: 1, max: 12 }),
  ])('están todos, una vez y en orden, y ninguna historia se parte', (seguidas, limite) => {
    const momentos = seguidas.flatMap(([historia, cuantos]) =>
      Array.from({ length: cuantos }, () => ({ historia })),
    );
    const trozos = enTrozos(momentos, limite);
    expect(trozos.flat()).toEqual(momentos.map((_, lugar) => lugar));
    for (const [cual, trozo] of trozos.entries()) {
      const suyas = new Set(trozo.map((lugar) => momentos[lugar]?.historia));
      if (trozo.length > limite) expect(suyas.size).toBe(1);
      const ultimo = momentos[trozo.at(-1) ?? 0]?.historia;
      const siguiente = trozos[cual + 1]?.[0];
      if (siguiente !== undefined) expect(momentos[siguiente]?.historia).not.toBe(ultimo);
    }
  });
});

describe('lo raro que es cada momento', () => {
  const colocado = (...sitios: readonly string[]): MomentoColocado => ({ texto: sitios.length, sitios });

  it('una cosa que solo está ahí en un momento pesa uno, y la que está en todos se reparte', () => {
    const pesos = pesar([[colocado('a', 'b')], [colocado('a', 'c')]]);
    expect(pesos).toEqual([
      { texto: 2, rareza: 1.5 },
      { texto: 2, rareza: 1.5 },
    ]);
  });

  test.prop([
    fc.array(fc.array(fc.constantFrom('a', 'b', 'c', 'd', 'e'), { maxLength: 6 }), {
      minLength: 1,
      maxLength: 12,
    }),
    fc.array(fc.integer({ min: 0, max: 12 }), { maxLength: 4 }),
  ])('sale lo mismo en una página que repartidos en varias', (momentos, cortes) => {
    const todos = momentos.map((sitios) => colocado(...sitios));
    const limites = [
      0,
      ...cortes.map((corte) => Math.min(corte, todos.length)).toSorted((a, b) => a - b),
      todos.length,
    ];
    const partidos = limites.slice(1).map((hasta, i) => todos.slice(limites[i], hasta));
    expect(pesar(partidos)).toEqual(pesar([todos]));
  });
});
