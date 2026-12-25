import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { lugarEn, numerosDe, saltoRedondo } from './ejes.ts';

describe('numerosDe', () => {
  test.each([
    { eje: { desde: 0, hasta: 10 }, salen: [0, 2, 4, 6, 8, 10] },
    { eje: { desde: 0, hasta: 7 }, salen: [0, 2, 4, 6] },
    { eje: { desde: 0, hasta: 0.6 }, salen: [0, 0.2, 0.4, 0.6] },
    { eje: { desde: 0, hasta: 263 }, salen: [0, 100, 200] },
    { eje: { desde: -4, hasta: 4 }, salen: [-4, -2, 0, 2, 4] },
    { eje: { desde: 1, hasta: 1000, multiplica: true }, salen: [1, 10, 100, 1000] },
  ])('de $eje.desde a $eje.hasta', ({ eje, salen }) => {
    expect(numerosDe(eje)).toEqual(salen);
  });

  test('de dos en dos, como los tamaños de una caché', () => {
    expect(numerosDe({ desde: 1024, hasta: 65_536, multiplica: true }, 3, 4)).toEqual([
      1024, 4096, 16_384, 65_536,
    ]);
    expect(numerosDe({ desde: 4, hasta: 32, multiplica: true }, 5, 2)).toEqual([4, 8, 16, 32]);
  });

  test('si multiplica y no cabe más de una potencia, lleva números redondos', () => {
    expect(numerosDe({ desde: 20, hasta: 90, multiplica: true })).toEqual([20, 40, 60, 80]);
    expect(numerosDe({ desde: 15, hasta: 120, multiplica: true })).toEqual([50, 100]);
  });

  test('son pocos, van en orden y ninguno se sale del eje', () => {
    const medida = fc.double({ min: -1e6, max: 1e6, noNaN: true });
    fc.assert(
      fc.property(medida, fc.double({ min: 1e-3, max: 1e6, noNaN: true }), (desde, largo) => {
        const eje = { desde, hasta: desde + largo };
        const numeros = numerosDe(eje, 5);
        expect(numeros.length).toBeLessThanOrEqual(6);
        const holgura = largo * 1e-6 + 1e-6;
        for (const [i, numero] of numeros.entries()) {
          expect(numero).toBeGreaterThanOrEqual(desde - holgura);
          expect(numero).toBeLessThanOrEqual(eje.hasta + holgura);
          if (i > 0) expect(numero).toBeGreaterThan(numeros[i - 1] ?? Infinity);
        }
      }),
    );
  });
});

describe('lugarEn', () => {
  test('la mitad de un eje, y lo que se sale se queda en el borde', () => {
    expect([-5, 0, 5, 10, 20].map((x) => lugarEn({ desde: 0, hasta: 10 }, x))).toEqual([0, 0, 0.5, 1, 1]);
  });

  test('si multiplica, 10 está a la mitad de 1 y 100', () => {
    const eje = { desde: 1, hasta: 100, multiplica: true };
    expect([0, 1, 10, 100].map((x) => lugarEn(eje, x))).toEqual([0, 0, 0.5, 1]);
  });

  test('un eje sin largo pone todo al principio', () => {
    expect(lugarEn({ desde: 3, hasta: 3 }, 3)).toBe(0);
  });
});

test('saltoRedondo da 1, 2 o 5 por una potencia de diez', () => {
  expect([10, 30, 7, 0.4, 1000].map((largo) => saltoRedondo(largo, 5))).toEqual([2, 10, 2, 0.1, 200]);
  expect(saltoRedondo(0, 5)).toBe(1);
});
