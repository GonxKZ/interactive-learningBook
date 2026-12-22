import { describe, expect, test } from 'vitest';
import { leerDecimal, leerEntero } from './decimal.ts';

describe('leerDecimal', () => {
  test.each([
    ['0,1', { negativo: false, cifras: 1n, escala: -1 }],
    ['0.1', { negativo: false, cifras: 1n, escala: -1 }],
    ['-12.50', { negativo: true, cifras: 1250n, escala: -2 }],
    ['−3', { negativo: true, cifras: 3n, escala: 0 }],
    ['+7', { negativo: false, cifras: 7n, escala: 0 }],
    ['1,4e-45', { negativo: false, cifras: 14n, escala: -46 }],
    ['1E+3', { negativo: false, cifras: 1n, escala: 3 }],
    [' .5 ', { negativo: false, cifras: 5n, escala: -1 }],
    ['5.', { negativo: false, cifras: 5n, escala: 0 }],
    ['12 345,5', { negativo: false, cifras: 123455n, escala: -1 }],
    ['16\u202F384', { negativo: false, cifras: 16384n, escala: 0 }],
    ['16 777 216', { negativo: false, cifras: 16777216n, escala: 0 }],
    ['-0', { negativo: true, cifras: 0n, escala: 0 }],
  ])('lee %s', (escrito, leido) => {
    expect(leerDecimal(escrito)).toEqual(leido);
  });

  test('el punto es la coma de quien programa', () => {
    expect(leerDecimal('1.024')).toEqual({ negativo: false, cifras: 1024n, escala: -3 });
  });

  test.each([
    '',
    '-',
    ',',
    '.',
    'hola',
    '1,2,3',
    '1.23.456',
    '1.234.56',
    '1.234.567',
    '1.234,5',
    '1,234.5',
    '1e',
    '1e1.5',
    '0x10',
    '1-2',
  ])('no entiende «%s»', (escrito) => {
    expect(leerDecimal(escrito)).toBeNull();
  });
});

describe('leerEntero', () => {
  test.each([
    ['300', 300n],
    ['-2', -2n],
    ['−2', -2n],
    ['+5', 5n],
    ['18\u202F446\u202F744\u202F073\u202F709\u202F551\u202F615', 18446744073709551615n],
    ['4 294 967 295', 4294967295n],
    ['0xFF', 255n],
    ['0xdead_beef', 0xdeadbeefn],
    ['-0x80', -128n],
    ['0b1010 0001', 0xa1n],
    [' 7 ', 7n],
  ])('lee %s', (escrito, leido) => {
    expect(leerEntero(escrito)).toBe(leido);
  });

  test.each(['', '-', 'hola', '1,5', '1.5', '1.024', '1.234.567', '0x', '0xG', '0b2', '1e3', '--1', '10.24'])(
    'no entiende «%s»',
    (escrito) => {
      expect(leerEntero(escrito)).toBeNull();
    },
  );
});
