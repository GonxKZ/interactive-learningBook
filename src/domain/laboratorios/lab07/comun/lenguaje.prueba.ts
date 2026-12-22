import { expect, it } from 'vitest';
import { enumerar } from './lenguaje.ts';

it.each([
  [[], 'ninguno'],
  [['a'], '`a`'],
  [['a', 'b'], '`a` y `b`'],
  [['a', 'b', 'c'], '`a`, `b` y `c`'],
  [['x', 'y'], '`x` e `y`'],
  [['y', 'x'], '`y` y `x`'],
  [['a', 'i2'], '`a` e `i2`'],
  [['a', 'izq'], '`a` e `izq`'],
  [['a', 'iota'], '`a` y `iota`'],
])('enumera %j', (nombres, esperado) => {
  expect(enumerar(nombres)).toBe(esperado);
});
