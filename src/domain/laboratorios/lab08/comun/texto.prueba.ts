import { describe, expect, it } from 'vitest';
import { conMayuscula, conMinuscula, cuantas, decimal, entero, enumerar, hex, tamano } from './texto.ts';

describe('enumerar', () => {
  it('junta los dos últimos con «y» y los demás con comas', () => {
    expect(enumerar(['3', '9', '12'])).toBe('3, 9 y 12');
    expect(enumerar(['3', '9'])).toBe('3 y 9');
    expect(enumerar(['3'])).toBe('3');
    expect(enumerar([])).toBe('');
  });
});

describe('cuantas', () => {
  it('pone el número delante y elige singular o plural', () => {
    expect(cuantas(1, 'línea', 'líneas')).toBe('1 línea');
    expect(cuantas(0, 'línea', 'líneas')).toBe('0 líneas');
    expect(cuantas(3, 'salto', 'saltos')).toBe('3 saltos');
  });
});

describe('hex', () => {
  it('escribe una dirección en hexadecimal con minúsculas', () => {
    expect(hex(0x1c)).toBe('0x1c');
    expect(hex(0)).toBe('0x0');
    expect(hex(0x10_0040)).toBe('0x100040');
  });
});

describe('entero', () => {
  it('separa los millares con un punto y deja en paz los números cortos', () => {
    expect([0, 7, 512, 1000, 8192, 65_536, 1_048_576].map(entero)).toEqual([
      '0',
      '7',
      '512',
      '1000',
      '8192',
      '65\u202F536',
      '1\u202F048\u202F576',
    ]);
  });
});

describe('decimal', () => {
  it('escribe una cifra detrás de la coma, y ninguna si sobra', () => {
    expect([2, 1.5, 0.25, 0.04, 1.96, 1234.5].map(decimal)).toEqual(['2', '1,5', '0,3', '0', '2', '1234,5']);
  });
});

describe('tamano', () => {
  it('usa KiB solo cuando salen justos', () => {
    expect([1, 48, 1023, 1024, 1500, 32_768, 2_097_152].map(tamano)).toEqual([
      '1 byte',
      '48 bytes',
      '1023 bytes',
      '1 KiB',
      '1500 bytes',
      '32 KiB',
      '2048 KiB',
    ]);
  });
});

describe('conMayuscula y conMinuscula', () => {
  it('cambian la primera letra y nada más', () => {
    expect(conMayuscula('meter el 5 en Denso')).toBe('Meter el 5 en Denso');
    expect(conMinuscula('El 5 ya está en Denso')).toBe('el 5 ya está en Denso');
    expect(conMayuscula('')).toBe('');
    expect(conMinuscula('')).toBe('');
  });
});
