import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { aHex, comoDireccion, conMenos, deHex, enDecimal, enPocoSitio, enUtf8 } from './numeros.ts';

describe('los números de 64 bits', () => {
  it('van y vuelven de sus 16 cifras', () => {
    expect(aHex(-1n)).toBe('ffffffffffffffff');
    expect(aHex(255n)).toBe('00000000000000ff');
    expect(deHex('00000000000000ff')).toBe(255n);
  });
  it('se leen con signo y con el signo menos de verdad', () => {
    expect(enDecimal(deHex('fffffffffffffffd'))).toBe('−3');
    expect(conMenos(3n)).toBe('3');
    expect(comoDireccion(0x401000)).toBe('0x401000');
  });
  it('en poco sitio, de los largos quedan las cuatro primeras cifras y las cuatro últimas', () => {
    expect(enPocoSitio('0x7fffffffdfb0')).toBe('0x7fff…dfb0');
    expect(enPocoSitio('0x123456789')).toBe('0x1234…6789');
    expect(enPocoSitio('0x12345678')).toBe('0x12345678');
    expect(enPocoSitio('−1234567890')).toBe('−1234567890');
  });
});

describe('los textos en bytes', () => {
  test.prop([fc.string({ unit: 'binary' })])(
    'salen como los codifica el propio motor de JavaScript',
    (texto) => {
      expect(enUtf8(texto)).toEqual([...new TextEncoder().encode(texto)]);
    },
  );
  it('gastan de uno a cuatro bytes por letra', () => {
    expect(['A', 'ñ', '€', '𝛑'].map((letra) => enUtf8(letra).length)).toEqual([1, 2, 3, 4]);
  });
});
