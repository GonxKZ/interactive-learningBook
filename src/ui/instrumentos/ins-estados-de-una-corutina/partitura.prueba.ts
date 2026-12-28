import { expect, it } from 'vitest';
import { hiloDe, naceElMarco } from './partitura.ts';

const comoPares = (turnos: Parameters<typeof hiloDe>[0]): readonly (readonly [number, number])[] =>
  hiloDe(turnos).map(({ paso, carril }) => [paso, carril]);

it('sin haber dado un paso, el control está en `main`', () => {
  expect(comoPares(['main'])).toEqual([[0, 0]]);
  expect(naceElMarco(['main', 'main'])).toBeNull();
});

it('corre quien tenía el control, y al acabar el paso cambia de carril', () => {
  const turnos = ['main', 'corutina', 'corutina', 'otra', 'main'] as const;
  expect(comoPares(turnos)).toEqual([
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [3, 1],
    [3, 2],
    [4, 2],
    [4, 0],
  ]);
  expect(naceElMarco(turnos)).toBe(1);
});
