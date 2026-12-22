import { describe, expect, it } from 'vitest';
import { cantidad, decimal, enumerar, hexadecimal, numero, tamano } from './textos.ts';

describe('cómo se escriben los números', () => {
  it('junta las cuatro cifras y separa con un espacio fino a partir de cinco', () => {
    expect(numero(7)).toBe('7');
    expect(numero(4096)).toBe('4096');
    expect(numero(10_000)).toBe('10\u202f000');
    expect(numero(16_777_216)).toBe('16\u202f777\u202f216');
    expect(numero(-12_345)).toBe('−12\u202f345');
  });

  it('pone coma en los decimales y no deja ceros de sobra', () => {
    expect(decimal(15.2588, 1)).toBe('15,3');
    expect(decimal(12.04, 1)).toBe('12');
    expect(decimal(1.205, 3)).toBe('1,205');
    expect(decimal(1.5, 3)).toBe('1,5');
    expect(decimal(100, 2)).toBe('100');
    expect(decimal(7.6, 0)).toBe('8');
    expect(decimal(32_000.5, 1)).toBe('32\u202f000,5');
  });

  it('concuerda la palabra con la cantidad', () => {
    expect(cantidad(1, 'byte', 'bytes')).toBe('1 byte');
    expect(cantidad(0, 'byte', 'bytes')).toBe('0 bytes');
    expect(cantidad(40_000, 'byte', 'bytes')).toBe('40\u202f000 bytes');
  });

  it('escribe los tamaños en la unidad en la que se leen mejor', () => {
    expect(tamano(1)).toBe('1 byte');
    expect(tamano(1000)).toBe('1000 bytes');
    expect(tamano(1024)).toBe('1 KiB');
    expect(tamano(4096)).toBe('4 KiB');
    expect(tamano(135_168)).toBe('132 KiB');
    expect(tamano(40_000_000)).toBe('38,1 MiB');
    expect(tamano(1_536)).toBe('1,5 KiB');
    expect(tamano(3 * 2 ** 30)).toBe('3 GiB');
  });

  it('agrupa las direcciones de cuatro en cuatro cifras desde el final', () => {
    expect(hexadecimal(0x40)).toBe('0x40');
    expect(hexadecimal(0x5555_5555_6000)).toBe('0x5555\u202f5555\u202f6000');
    expect(hexadecimal(0x1_2345)).toBe('0x1\u202f2345');
  });

  it('enumera como se habla', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['a'])).toBe('a');
    expect(enumerar(['a', 'b', 'c'])).toBe('a, b y c');
    expect(enumerar(['código', 'iconos'])).toBe('código e iconos');
    expect(enumerar(['agua', 'hielo'])).toBe('agua y hielo');
  });
});
