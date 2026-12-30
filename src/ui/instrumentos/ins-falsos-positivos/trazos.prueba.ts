import { expect, test } from 'vitest';
import { cuadros, hasta } from './trazos.ts';

test('cada cuadro va en el centro de su casilla, y al acabar la fila se baja a la siguiente', () => {
  expect(cuadros([0, 5], 4, 0.5)).toBe('M0.25 0.25h0.5v0.5h-0.5zM1.25 1.25h0.5v0.5h-0.5z');
  expect(cuadros([], 4, 0.5)).toBe('');
});

test('los que van de uno a otro, sin el último', () => {
  expect(hasta(3)).toEqual([0, 1, 2]);
  expect(hasta(5, 3)).toEqual([3, 4]);
  expect(hasta(2, 4)).toEqual([]);
});
