import { describe, expect, it } from 'vitest';
import { bitsDeFloat, camposDeFloat, cambiarBit, hexDeFloat } from './binario32.ts';

describe('un float por dentro', () => {
  it.each([
    ['cero', 0, 0x0000_0000, '00000000'],
    ['cero negativo, que solo se distingue por los bits', -0, 0x8000_0000, '80000000'],
    ['uno', 1, 0x3f80_0000, '3f800000'],
    ['menos uno y medio', -1.5, 0xbfc0_0000, 'bfc00000'],
    ['un décimo, redondeado al float más cercano', 0.1, 0x3dcc_cccd, '3dcccccd'],
  ])('%s', (_, valor, bits, hex) => {
    expect(bitsDeFloat(valor)).toBe(bits);
    expect(hexDeFloat(valor)).toBe(hex);
  });

  it('se reparte en signo, exponente y fracción', () => {
    expect(camposDeFloat(-1.5)).toEqual({ signo: 1, exponente: 127, fraccion: 0x40_0000 });
    expect(camposDeFloat(2 ** -7)).toEqual({ signo: 0, exponente: 120, fraccion: 0 });
    expect(camposDeFloat(0.1)).toEqual({ signo: 0, exponente: 123, fraccion: 0x4c_cccd });
  });

  it('cambiar un bit cambia más cuanto más a la izquierda está', () => {
    expect(cambiarBit(1, 0)).toBe(1 + 2 ** -23);
    expect(cambiarBit(1, 22)).toBe(1.5);
    expect(cambiarBit(1, 23)).toBe(0.5);
    expect(cambiarBit(1, 30)).toBe(Infinity);
    expect(cambiarBit(1, 31)).toBe(-1);
  });

  it('cambiarlo dos veces lo deja como estaba', () => {
    for (let bit = 0; bit < 32; bit += 1)
      expect(cambiarBit(cambiarBit(0.1, bit), bit)).toBe(Math.fround(0.1));
  });
});
