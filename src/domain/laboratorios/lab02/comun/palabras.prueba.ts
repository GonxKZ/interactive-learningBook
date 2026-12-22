import { describe, expect, it } from 'vitest';
import { contar, decimal, enBinario, enumerar, hexadecimal, numero } from './palabras.ts';

describe('los números en una frase', () => {
  it.each([
    [0, '0'],
    [4096, '4096'],
    [56_320, '56\u00a0320'],
    [1_234_567, '1\u00a0234\u00a0567'],
    [-5, '−5'],
    [-12_345, '−12\u00a0345'],
  ])('%d se escribe «%s»', (valor, escrito) => {
    expect(numero(valor)).toBe(escrito);
  });

  it.each([
    [0.87, '0,9'],
    [27, '27'],
    [26.95, '27'],
    [12_345.6, '12\u00a0345,6'],
  ])('%d, con un decimal como mucho, es «%s»', (valor, escrito) => {
    expect(decimal(valor)).toBe(escrito);
  });
});

describe('contar y enumerar', () => {
  it('concuerda con cuántos hay', () => {
    expect([0, 1, 2].map((cuantos) => contar(cuantos, 'fallo'))).toEqual(['0 fallos', '1 fallo', '2 fallos']);
    expect(contar(6, 'fallo forzoso', 'fallos forzosos')).toBe('6 fallos forzosos');
  });

  it.each([
    [[], ''],
    [['a'], 'a'],
    [['a', 'b'], 'a y b'],
    [['a', 'b', 'c'], 'a, b y c'],
  ])('%j se lee «%s»', (cosas, escrito) => {
    expect(enumerar(cosas)).toBe(escrito);
  });
});

describe('las direcciones', () => {
  it('van en hexadecimal con ceros delante si hacen falta', () => {
    expect([hexadecimal(0x48), hexadecimal(0x48, 3), hexadecimal(0x1234, 3)]).toEqual([
      '0x48',
      '0x048',
      '0x1234',
    ]);
  });

  it('en binario se quedan con los bits de menos peso que se pidan', () => {
    expect([enBinario(5, 4), enBinario(0b1101, 2), enBinario(7, 0)]).toEqual(['0101', '01', '']);
  });
});
