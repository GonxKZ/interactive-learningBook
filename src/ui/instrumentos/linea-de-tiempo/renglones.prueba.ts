import { describe, expect, it } from 'vitest';
import { alcance, repartirHuecos, saltoEnPapel, zonasDelRenglon } from './renglones.ts';

describe('los huecos entre los ratos', () => {
  it('se reparten a medias entre los dos vecinos', () => {
    const ratos = [
      { desde: 3, hasta: 5 },
      { desde: 6, hasta: 7 },
      { desde: 11, hasta: 14 },
    ];
    expect(repartirHuecos(ratos, 40)).toEqual([
      { desde: 0, hasta: 5.5 },
      { desde: 5.5, hasta: 9 },
      { desde: 9, hasta: 40 },
    ]);
    expect(repartirHuecos([{ desde: 3, hasta: 50 }], 40)).toEqual([{ desde: 0, hasta: 50 }]);
    expect(repartirHuecos([], 40)).toEqual([]);
  });

  it('dejan sitio para un dedo aunque haya poco', () => {
    const zonas = zonasDelRenglon(
      [
        { desde: 0, hasta: 1 },
        { desde: 2, hasta: 3 },
        { desde: 10, hasta: 20 },
      ],
      20,
      4,
    );
    for (const { desde, hasta } of zonas) expect(hasta - desde).toBeGreaterThanOrEqual(4);
  });
});

it('en papel los números del eje no se pisan', () => {
  expect([20, 40, 80, 300, 1000].map(saltoEnPapel)).toEqual([5, 10, 20, 100, 200]);
});

it('el dedo llega más allá de lo estrecho por los dos lados', () => {
  expect(alcance({ desde: 4, hasta: 5 }, { desde: 2, hasta: 8 })).toEqual({
    '--antes-de': 2,
    '--despues-de': 3,
  });
});
