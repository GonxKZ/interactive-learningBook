import { describe, expect, it } from 'vitest';
import { conComa, duracion, enCifras, enumerar, unaOVarias } from './numeros.ts';

describe('enCifras', () => {
  it('deja juntas las cuatro cifras y, desde cinco, separa los millares con un espacio fino', () => {
    expect(enCifras(0)).toBe('0');
    expect(enCifras(999)).toBe('999');
    expect(enCifras(1024)).toBe('1024');
    expect(enCifras(25_600)).toBe('25\u202F600');
    expect(enCifras(1_234_567)).toBe('1\u202F234\u202F567');
    expect(enCifras(-1500)).toBe('-1500');
    expect(enCifras(-15_000)).toBe('-15\u202F000');
  });
});

describe('conComa', () => {
  it('escribe los decimales con coma y redondea a las cifras pedidas', () => {
    expect(conComa(10.1, 1)).toBe('10,1');
    expect(conComa(1, 1)).toBe('1,0');
    expect(conComa(1234.5, 1)).toBe('1234,5');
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
