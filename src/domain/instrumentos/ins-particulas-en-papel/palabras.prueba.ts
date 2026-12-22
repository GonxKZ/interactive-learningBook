import { describe, expect, it } from 'vitest';
import { conMillares, enumerar, escribirCuenta, escribirNumero } from './palabras.ts';

describe('los números de la caja', () => {
  it.each([
    [0, '0'],
    [9999, '9999'],
    [10_000, '10\u202f000'],
    [160_000, '160\u202f000'],
    [1_234_567, '1\u202f234\u202f567'],
  ])('%i se escribe con un espacio estrecho cada tres cifras, desde la quinta', (numero, escrito) => {
    expect(conMillares(numero)).toBe(escrito);
  });

  it('el signo menos es el de verdad, también en las cuentas', () => {
    expect([0, 7, -1].map(escribirNumero)).toEqual(['0', '7', '−1']);
    expect(escribirCuenta(9, 1)).toBe('9 + 1 = 10');
    expect(escribirCuenta(0, -1)).toBe('0 − 1 = −1');
  });
});

describe('las listas', () => {
  it.each([
    [[], ''],
    [['A'], 'A'],
    [['A', 'B'], 'A y B'],
    [['A', 'B', 'C', 'D'], 'A, B, C y D'],
  ])('%j', (cosas, escrita) => {
    expect(enumerar(cosas)).toBe(escrita);
  });
});
