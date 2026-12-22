import { createHash } from 'node:crypto';
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { md5EnHexadecimal } from './md5.ts';

const deNode = (texto: string): string => createHash('md5').update(texto, 'utf8').digest('hex');

describe('el MD5 del dominio frente al de OpenSSL', () => {
  test.prop([fc.string({ unit: 'binary', maxLength: 300 })])('coincide con cualquier texto', (texto) => {
    expect(md5EnHexadecimal(texto)).toBe(deNode(texto));
  });

  test.prop([fc.integer({ min: 0, max: 200 })])(
    'coincide en cada longitud, también al borde de un bloque',
    (n) => {
      expect(md5EnHexadecimal('x'.repeat(n))).toBe(deNode('x'.repeat(n)));
    },
  );

  test.prop([fc.string({ unit: fc.constantFrom('\ud800', '\udc00', 'a', 'é', '€', '𝄞'), maxLength: 40 })])(
    'escribe medio par sustituto como lo hace Node',
    (texto) => {
      expect(md5EnHexadecimal(texto)).toBe(deNode(texto));
    },
  );
});
