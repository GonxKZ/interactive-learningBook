import { describe, expect, it } from 'vitest';
import { contar, enBinario, enumerar, hexadecimal } from './palabras.ts';

describe('contar y enumerar', () => {
  it('concuerda con cuántos hay', () => {
    expect([0, 1, 2].map((cuantos) => contar(cuantos, 'fallo'))).toEqual(['0 fallos', '1 fallo', '2 fallos']);
    expect(contar(6, 'fallo obligatorio', 'fallos obligatorios')).toBe('6 fallos obligatorios');
    expect(contar(56_320, 'byte')).toBe('56\u202F320 bytes');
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
