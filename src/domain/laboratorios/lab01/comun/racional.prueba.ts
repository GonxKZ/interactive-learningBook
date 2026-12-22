import { describe, expect, it } from 'vitest';
import {
  cientifica,
  compararRacionales,
  decimalCompleto,
  dividirRacionales,
  multiplicarRacionales,
  opuesto,
  porPotenciaDeDos,
  racional,
  restarRacionales,
  sumarRacionales,
} from './racional.ts';

describe('las fracciones exactas', () => {
  it('se guardan reducidas y con el denominador positivo', () => {
    expect(racional(6n, -4n)).toEqual({ num: -3n, den: 2n });
    expect(racional(0n, 7n)).toEqual({ num: 0n, den: 1n });
    expect(racional(5n)).toEqual({ num: 5n, den: 1n });
  });

  it('suman, restan, multiplican y dividen sin perder nada', () => {
    const [decimo, quinto] = [racional(1n, 10n), racional(1n, 5n)];
    expect(sumarRacionales(decimo, quinto)).toEqual(racional(3n, 10n));
    expect(restarRacionales(decimo, quinto)).toEqual(racional(-1n, 10n));
    expect(multiplicarRacionales(decimo, quinto)).toEqual(racional(1n, 50n));
    expect(dividirRacionales(decimo, quinto)).toEqual(racional(1n, 2n));
    expect(dividirRacionales(decimo, racional(0n))).toBeNull();
    expect(opuesto(decimo)).toEqual(racional(-1n, 10n));
  });

  it('se multiplican por potencias de dos, también negativas', () => {
    expect(porPotenciaDeDos(3n, 2)).toEqual(racional(12n));
    expect(porPotenciaDeDos(3n, -2)).toEqual(racional(3n, 4n));
  });

  it('se ordenan', () => {
    expect(compararRacionales(racional(1n, 3n), racional(1n, 2n))).toBe(-1);
    expect(compararRacionales(racional(2n, 4n), racional(1n, 2n))).toBe(0);
    expect(compararRacionales(racional(1n, 2n), racional(-1n, 2n))).toBe(1);
  });
});

describe('escribir una fracción', () => {
  it('con todas sus cifras, si se acaban', () => {
    expect(decimalCompleto(racional(1n, 8n))).toBe('0,125');
    expect(decimalCompleto(racional(-33_554_433n, 2n))).toBe('−16.777.216,5');
    expect(decimalCompleto(racional(1200n))).toBe('1.200');
    expect(decimalCompleto(racional(3n, 50n))).toBe('0,06');
    expect(decimalCompleto(racional(0n))).toBe('0');
    expect(decimalCompleto(racional(1n, 3n))).toBeNull();
  });

  it('en notación científica, con las cifras que se pidan y redondeando la última', () => {
    expect(cientifica(racional(1n, 3n), 3)).toBe('3,33 × 10⁻¹');
    expect(cientifica(racional(-2n, 3n), 3)).toBe('−6,67 × 10⁻¹');
    expect(cientifica(racional(1n, 10n ** 17n), 3)).toBe('10⁻¹⁷');
    expect(cientifica(racional(12_345n), 3)).toBe('1,23 × 10⁴');
    expect(cientifica(racional(12_350n), 3)).toBe('1,24 × 10⁴');
    expect(cientifica(racional(12_450n), 3)).toBe('1,24 × 10⁴');
    expect(cientifica(racional(9_999n), 3)).toBe('10⁴');
    expect(cientifica(racional(999n, 1000n), 2)).toBe('1');
    expect(cientifica(racional(5n), 2)).toBe('5');
    expect(cientifica(racional(0n), 2)).toBe('0');
  });
});
