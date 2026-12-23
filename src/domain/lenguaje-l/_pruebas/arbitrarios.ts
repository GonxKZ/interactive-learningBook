/** De dónde salen al azar los programas y las partículas de las propiedades. */
import { fc } from '@fast-check/vitest';
import type { Particula } from '../anfitrion.ts';

/** Las decisiones con las que `programaDe` escribe un programa. */
export const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 400, size: 'max' });

const real = fc.float({ noDefaultInfinity: false });
const entero = fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n });
export const particula: fc.Arbitrary<Particula> = fc.record({
  id: entero,
  x: real,
  y: real,
  vx: real,
  vy: real,
  edad: entero,
});
