import { describe, expect, it } from 'vitest';
import { bytesDeNumero, enDecimal, enHexadecimal, leerNumero, pesoDeByte } from './numeros.ts';

const HOLA = [0x68, 0x6f, 0x6c, 0x61];

describe('leer un número', () => {
  it('da el resultado del programa del capítulo', () => {
    expect(leerNumero(HOLA, 'u32', 'little')).toEqual({
      valor: '1\u202F634\u202F496\u202F360',
      conSigno: null,
    });
    expect(leerNumero(HOLA, 'f32', 'little')).toEqual({ valor: '2,725912 · 10²⁰', conSigno: null });
  });

  it('en big-endian los mismos bytes dan otro', () => {
    expect(leerNumero([0x01, 0x23, 0x45, 0x67], 'u32', 'big').valor).toBe('19\u202F088\u202F743');
    expect(leerNumero([0x67, 0x45, 0x23, 0x01], 'u32', 'little').valor).toBe('19\u202F088\u202F743');
  });

  it('dice cuánto vale con signo si empieza por 1', () => {
    expect(leerNumero([0xfb], 'u8', 'little')).toEqual({ valor: '251', conSigno: '−5' });
    expect(leerNumero([0xff, 0x7f], 'u16', 'little')).toEqual({ valor: '32\u202F767', conSigno: null });
    expect(leerNumero([0xff, 0x7f], 'u16', 'big')).toEqual({ valor: '65\u202F407', conSigno: '−129' });
  });

  it('no pierde cifras con ocho bytes', () => {
    expect(leerNumero([255, 255, 255, 255, 255, 255, 255, 255], 'u64', 'big')).toEqual({
      valor: '18\u202F446\u202F744\u202F073\u202F709\u202F551\u202F615',
      conSigno: '−1',
    });
  });

  it('los números con decimales, con coma', () => {
    const doble = (hexadecimal: string): string =>
      leerNumero(
        hexadecimal.split(' ').map((b) => Number.parseInt(b, 16)),
        'f64',
        'big',
      ).valor;
    expect(doble('3f f0 00 00 00 00 00 00')).toBe('1');
    expect(doble('40 58 61 61 61 61 61 61')).toBe('97,52156862745097');
    expect(doble('bf b9 99 99 99 99 99 9a')).toBe('−0,1');
    expect(doble('7f f0 00 00 00 00 00 00')).toBe('infinito');
    expect(doble('ff f0 00 00 00 00 00 00')).toBe('−infinito');
    expect(doble('7f f8 00 00 00 00 00 00')).toBe('no es un número');
    expect(doble('80 00 00 00 00 00 00 00')).toBe('−0');
  });
});

describe('escribir un número', () => {
  it('lo deja en el orden que se pida', () => {
    expect(bytesDeNumero(80, 'u32', 'little')).toEqual([80, 0, 0, 0]);
    expect(bytesDeNumero(80, 'u32', 'big')).toEqual([0, 0, 0, 80]);
    expect(bytesDeNumero(-2, 'u16', 'big')).toEqual([0xff, 0xfe]);
    expect(bytesDeNumero(1, 'f32', 'little')).toEqual([0, 0, 0x80, 0x3f]);
  });

  it('dice que no a lo que no cabe', () => {
    expect(bytesDeNumero(256, 'u8', 'little')).toBeNull();
    expect(bytesDeNumero(-129, 'u8', 'little')).toBeNull();
    expect(bytesDeNumero(1.5, 'u32', 'little')).toBeNull();
    expect(bytesDeNumero(Number.NaN, 'u32', 'little')).toBeNull();
  });

  it('un entero de ocho bytes no pierde cifras, aunque un número de JavaScript las perdiera', () => {
    const todos = Array.from({ length: 8 }, () => 0xff);
    expect(bytesDeNumero(18_446_744_073_709_551_615n, 'u64', 'little')).toEqual(todos);
    expect(bytesDeNumero(9_007_199_254_740_993n, 'u64', 'big')).toEqual([0, 0x20, 0, 0, 0, 0, 0, 1]);
    expect(bytesDeNumero(18_446_744_073_709_551_616n, 'u64', 'little')).toBeNull();
    expect(bytesDeNumero(80n, 'f64', 'big')).toEqual(bytesDeNumero(80, 'f64', 'big'));
    expect(bytesDeNumero(80n, 'f32', 'big')).toEqual(bytesDeNumero(80, 'f32', 'big'));
  });
});

describe('cómo se escriben', () => {
  it('un byte son dos cifras hexadecimales', () => {
    expect([0, 10, 255].map(enHexadecimal)).toEqual(['00', '0a', 'ff']);
  });

  it('los números enormes y los diminutos van con potencias de diez', () => {
    expect([1e15, 1e16, 0.001, 0.0001, 1.5e-7].map((n) => enDecimal(n, 17))).toEqual([
      '1\u202F000\u202F000\u202F000\u202F000\u202F000',
      '1 · 10¹⁶',
      '0,001',
      '1 · 10⁻⁴',
      '1,5 · 10⁻⁷',
    ]);
  });

  it('el peso de cada byte depende del orden', () => {
    expect([0, 1, 2, 3].map((lugar) => pesoDeByte(lugar, 4, 'little'))).toEqual(['1', '256', '256²', '256³']);
    expect([0, 1, 2, 3].map((lugar) => pesoDeByte(lugar, 4, 'big'))).toEqual(['256³', '256²', '256', '1']);
  });
});
