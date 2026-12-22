import { describe, expect, it } from 'vitest';
import { conUnDecimal, enumerar, mayuscula, nombrarCarriles, plural } from './texto.ts';

const seguidos = (desde: number, hasta: number): number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, cual) => desde + cual);

describe('las frases que comparten las mesas', () => {
  it('concuerdan en número', () => {
    expect([
      plural(1, 'viaje', 'viajes'),
      plural(0, 'viaje', 'viajes'),
      plural(2, 'viaje', 'viajes'),
      plural(15_000, 'viaje', 'viajes'),
    ]).toEqual(['1 viaje', '0 viajes', '2 viajes', '15\u202F000 viajes']);
  });

  it('enumeran con comas y una «y»', () => {
    expect([enumerar([]), enumerar([3]), enumerar([3, 4]), enumerar(['a', 'b', 'c'])]).toEqual([
      '',
      '3',
      '3 y 4',
      'a, b y c',
    ]);
  });

  it('escriben los decimales con coma y empiezan con mayúscula', () => {
    expect([conUnDecimal(12.345), conUnDecimal(2), mayuscula('el carril'), mayuscula('')]).toEqual([
      '12,3',
      '2,0',
      'El carril',
      '',
    ]);
  });

  it('nombran a los carriles de la manera más corta', () => {
    const pares = seguidos(0, 15).map((cual) => 2 * cual);
    expect(nombrarCarriles([7])).toBe('el carril 7');
    expect(nombrarCarriles([7, 8])).toBe('los carriles 7 y 8');
    expect(nombrarCarriles([7, 8, 9])).toBe('los carriles 7 a 9');
    expect(nombrarCarriles([7, 8, 10])).toBe('los carriles 7, 8 y 10');
    expect(nombrarCarriles([1, 8, 10, 12, 30])).toBe('5 carriles');
    expect(nombrarCarriles(seguidos(0, 31))).toBe('los 32 carriles');
    expect(nombrarCarriles(seguidos(0, 15))).toBe('los carriles 0 a 15');
    expect(nombrarCarriles(pares)).toBe('los carriles pares');
    expect(nombrarCarriles(pares.map((carril) => carril + 1))).toBe('los carriles impares');
    expect(nombrarCarriles(pares.slice(1))).toBe('15 carriles');
    expect(nombrarCarriles([...pares.slice(1), 31])).toBe('16 carriles');
  });
});
