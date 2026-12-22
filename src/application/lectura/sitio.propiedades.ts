import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { escribirSitio, leerSitio } from './sitio.ts';

describe('la dirección de un sitio', () => {
  test.prop([
    fc.record({
      bloque: fc.integer({ min: 1, max: 999_999 }),
      letra: fc.integer({ min: 0, max: 9_999_999 }),
    }),
  ])('se lee como se escribió', (sitio) => {
    expect(leerSitio(escribirSitio(sitio))).toEqual(sitio);
  });
});
