import { describe, expect, it } from 'vitest';
import { conUnDecimal, duracion, enumerar, unaOVarias } from './numeros.ts';

describe('conUnDecimal', () => {
  it('escribe siempre un decimal, aunque sea cero', () => {
    expect(conUnDecimal(10.1)).toBe('10,1');
    expect(conUnDecimal(1)).toBe('1,0');
    expect(conUnDecimal(33.333)).toBe('33,3');
    expect(conUnDecimal(1234.56)).toBe('1234,6');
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
    expect(duracion(12_345_000_000_000)).toBe('12\u202F345 s');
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

describe('unaOVarias', () => {
  it('concuerda con la cantidad', () => {
    expect(unaOVarias(1, 'petición', 'peticiones')).toBe('1 petición');
    expect(unaOVarias(0, 'petición', 'peticiones')).toBe('0 peticiones');
    expect(unaOVarias(12_000, 'fallo', 'fallos')).toBe('12\u202F000 fallos');
  });
});
