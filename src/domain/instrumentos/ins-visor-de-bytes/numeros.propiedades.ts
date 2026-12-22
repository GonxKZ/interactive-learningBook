import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { bytesDeNumero, enteroDe, leerNumero } from './numeros.ts';

const byte = fc.integer({ min: 0, max: 255 });

describe('propiedades de los números', () => {
  it('dar la vuelta a los bytes es lo mismo que cambiar de orden', () => {
    fc.assert(
      fc.property(fc.array(byte, { minLength: 4, maxLength: 4 }), (bytes) => {
        for (const como of ['u32', 'f32'] as const) {
          expect(leerNumero(bytes, como, 'big')).toEqual(leerNumero(bytes.toReversed(), como, 'little'));
        }
      }),
    );
  });

  it('un entero es la suma de cada byte por su peso', () => {
    fc.assert(
      fc.property(fc.array(byte, { minLength: 1, maxLength: 8 }), (bytes) => {
        const suma = bytes.reduce((total, b, lugar) => total + BigInt(b) * 256n ** BigInt(lugar), 0n);
        expect(enteroDe(bytes, 'little')).toBe(suma);
      }),
    );
  });

  it('se lee lo que se escribe', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffff_ffff }), fc.constantFrom('little', 'big'), (n, orden) => {
        expect(enteroDe(bytesDeNumero(n, 'u32', orden) ?? [], orden)).toBe(BigInt(n));
      }),
    );
  });
});
