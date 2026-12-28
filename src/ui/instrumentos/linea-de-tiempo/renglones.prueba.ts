import { expect, it } from 'vitest';
import { saltoEnPapel } from './renglones.ts';

it('en papel los números del eje no se pisan', () => {
  expect([20, 40, 80, 300, 1000].map(saltoEnPapel)).toEqual([5, 10, 20, 100, 200]);
});
