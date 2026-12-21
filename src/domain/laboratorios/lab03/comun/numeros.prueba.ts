import { describe, expect, it } from 'vitest';
import { conComa, conPuntos, duracion, enumerar } from './numeros.ts';

describe('conPuntos', () => {
  it('separa los millares con punto, también en los números de cuatro cifras', () => {
    expect(conPuntos(0)).toBe('0');
    expect(conPuntos(999)).toBe('999');
    expect(conPuntos(1024)).toBe('1.024');
    expect(conPuntos(25_600)).toBe('25.600');
    expect(conPuntos(1_234_567)).toBe('1.234.567');
    expect(conPuntos(-1500)).toBe('-1.500');
  });
});

describe('conComa', () => {
  it('escribe los decimales con coma y redondea a las cifras pedidas', () => {
    expect(conComa(10.1, 1)).toBe('10,1');
    expect(conComa(1, 1)).toBe('1,0');
    expect(conComa(1234.5, 1)).toBe('1.234,5');
    expect(conComa(0.256, 2)).toBe('0,26');
    expect(conComa(7, 0)).toBe('7');
  });
});

describe('duracion', () => {
  it('elige la unidad que deja entre una y tres cifras enteras y calla el decimal si es cero', () => {
    expect(duracion(0)).toBe('0 ns');
    expect(duracion(100)).toBe('100 ns');
    expect(duracion(999)).toBe('999 ns');
    expect(duracion(1000)).toBe('1 µs');
    expect(duracion(10_100)).toBe('10,1 µs');
    expect(duracion(1_000_100)).toBe('1 ms');
    expect(duracion(10_000_000)).toBe('10 ms');
    expect(duracion(2_300_000_000)).toBe('2,3 s');
    expect(duracion(12_345_000_000_000)).toBe('12.345 s');
  });
});

describe('enumerar', () => {
  it('une una lista como se dice en español', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['1'])).toBe('1');
    expect(enumerar(['1', '2'])).toBe('1 y 2');
    expect(enumerar(['1', '2', '4'])).toBe('1, 2 y 4');
  });
});
