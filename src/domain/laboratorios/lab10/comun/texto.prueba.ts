import { describe, expect, it } from 'vitest';
import { cifra, contar, enumerar, hexadecimal, tamano } from './texto.ts';

describe('los números de las narraciones', () => {
  it.each([
    [0, 0, '0'],
    [1024, 0, '1024'],
    [1_048_576, 0, '1\u202F048\u202F576'],
    [-1234.567, 2, '−1234,57'],
    [0.5, 3, '0,500'],
    [999.96, 1, '1000,0'],
    [0.123_45, 4, '0,1235'],
    [-0.0001, 2, '0,00'],
  ] as const)('%f con %i decimales es %s', (numero, decimales, texto) => {
    expect(cifra(numero, decimales)).toBe(texto);
  });

  it('cuenta en singular y en plural', () => {
    expect(contar(1, 'línea', 'líneas')).toBe('1 línea');
    expect(contar(0, 'línea', 'líneas')).toBe('0 líneas');
    expect(contar(2048, 'línea', 'líneas')).toBe('2048 líneas');
  });

  it('escribe los tamaños en la unidad que da un número corto', () => {
    expect(tamano(1)).toBe('1 byte');
    expect(tamano(768)).toBe('768 bytes');
    expect(tamano(1024)).toBe('1 KiB');
    expect(tamano(1536)).toBe('1,5 KiB');
    expect(tamano(16 * 1024 * 1024)).toBe('16 MiB');
    expect(tamano(1024 * 1024 - 1)).toBe('1024 KiB');
  });

  it('enumera con comas y una «y» al final', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['x'])).toBe('x');
    expect(enumerar(['x', 'y'])).toBe('x e y');
    expect(enumerar(['a', 'b', 'c'])).toBe('a, b y c');
    expect(enumerar(['a', 'hilos'])).toBe('a e hilos');
    expect(enumerar(['a', 'hierro'])).toBe('a y hierro');
    expect(enumerar(['b', 'ida'])).toBe('b e ida');
  });

  it('escribe las direcciones en hexadecimal', () => {
    expect(hexadecimal(0x1_0040)).toBe('0x10040');
  });
});
