import { describe, expect, it } from 'vitest';
import { cuantas, enumerar, hex } from './texto.ts';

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
