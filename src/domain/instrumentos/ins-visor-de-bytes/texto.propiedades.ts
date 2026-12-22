import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { codificar, deLatin1, descodificar, enLatin1 } from './texto.ts';

const estricto = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/** Bytes al azar, con muchos de los que hay en las fronteras de UTF-8. */
const byte = fc.oneof(
  fc.integer({ min: 0, max: 255 }),
  fc.constantFrom(
    0x7f,
    0x80,
    0x8f,
    0x90,
    0x9f,
    0xa0,
    0xbf,
    0xc0,
    0xc1,
    0xc2,
    0xdf,
    0xe0,
    0xed,
    0xef,
    0xf0,
    0xf4,
  ),
);

describe('propiedades del texto', () => {
  it('escribe lo mismo que TextEncoder', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), (texto) => {
        expect(codificar(texto)).toEqual([...new TextEncoder().encode(texto)]);
      }),
    );
  });

  it('acepta y rechaza lo mismo que TextDecoder', () => {
    fc.assert(
      fc.property(fc.array(byte, { maxLength: 12 }), (bytes) => {
        const { caracteres, error } = descodificar(bytes);
        const leido = caracteres.map(({ texto }) => texto).join('');
        if (error === null) {
          expect(leido).toBe(estricto.decode(Uint8Array.from(bytes)));
        } else {
          expect(() => estricto.decode(Uint8Array.from(bytes))).toThrow();
          expect(leido).toBe(estricto.decode(Uint8Array.from(bytes.slice(0, error.lugar))));
        }
      }),
      { numRuns: casos(2000) },
    );
  });

  it('Latin-1 va y vuelve con cualquier byte', () => {
    fc.assert(
      fc.property(fc.array(byte), (bytes) => {
        expect(enLatin1(deLatin1(bytes))).toEqual(bytes);
      }),
    );
  });
});
