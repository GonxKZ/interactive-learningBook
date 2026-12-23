/** Peceras al azar para las pruebas de esta mesa. */
import { fc } from '@fast-check/vitest';
import type { Mundo } from '../disposicion.ts';

export const mundos: fc.Arbitrary<Mundo> = fc.record({
  cuantas: fc.integer({ min: 1, max: 40 }),
  semilla: fc.integer({ min: 0, max: 2 ** 31 }),
  clases: fc.constantFrom(1, 3, 4),
  bytesFrios: fc.integer({ min: 0, max: 16 }).map((palabras) => palabras * 4),
  barajados: fc.boolean(),
});
