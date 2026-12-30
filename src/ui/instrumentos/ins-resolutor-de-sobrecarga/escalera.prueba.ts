import { describe, expect, test } from 'vitest';
import { hiloDe, sitioDe } from './escalera.ts';
import type { Reparto } from './escalera.ts';

const REPARTO: Reparto = { argumentos: 2, carriles: 3 };

describe('dónde va cada ficha', () => {
  test('cuanto menos haya que hacerle al argumento, más arriba', () => {
    const alturas = (['exacta', 'promocion', 'conversion', 'constructor', 'puntos'] as const).map(
      (rango) => sitioDe({ rango, argumento: 0, carril: 1 }, REPARTO).y,
    );
    expect(alturas).toEqual([10, 30, 50, 70, 90]);
  });

  test('cada función sube por su carril, y cada argumento tiene los suyos', () => {
    const x = (argumento: number, carril: number): number =>
      Math.round(sitioDe({ rango: 'exacta', argumento, carril }, REPARTO).x);
    expect([x(0, 0), x(0, 1), x(0, 2)]).toEqual([8, 25, 42]);
    expect([x(1, 0), x(1, 1), x(1, 2)]).toEqual([58, 75, 92]);
  });

  test('en el mismo escalón, casi a la misma altura, y nunca en la misma', () => {
    const y = (carril: number): number => sitioDe({ rango: 'exacta', argumento: 0, carril }, REPARTO).y;
    expect(new Set([y(0), y(1), y(2)]).size).toBe(3);
    expect(Math.abs(y(2) - y(0))).toBeLessThan(5);
  });

  test('si son muchas, van a dos alturas del mismo escalón para no pisarse', () => {
    const lleno: Reparto = { argumentos: 3, carriles: 6 };
    const [una, otra] = [0, 1].map(
      (carril) => sitioDe({ rango: 'conversion', argumento: 0, carril }, lleno).y,
    );
    expect(Math.abs((una ?? 0) - (otra ?? 0))).toBeGreaterThan(7);
    for (const y of [una ?? 0, otra ?? 0]) {
      expect(y).toBeGreaterThan(41);
      expect(y).toBeLessThan(59);
    }
  });
});

test('el hilo va de ficha en ficha', () => {
  expect(
    hiloDe([
      { x: 25, y: 10 },
      { x: 75, y: 50 },
    ]),
  ).toBe('M25 10C50 10 50 50 75 50');
});
