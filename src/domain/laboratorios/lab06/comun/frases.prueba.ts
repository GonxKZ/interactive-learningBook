import { describe, expect, it } from 'vitest';
import { contar, enumerar } from './frases.ts';

describe('enumerar y contar', () => {
  it('pone comas y una conjunción al final', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['C'])).toBe('C');
    expect(enumerar(['C', 'C++', 'Java'])).toBe('C, C++ y Java');
  });

  it('usa «e» delante del sonido de la i', () => {
    expect(enumerar(['C', 'Italia'])).toBe('C e Italia');
    expect(enumerar(['C', 'hilos'])).toBe('C e hilos');
    expect(enumerar(['C', 'China'])).toBe('C y China');
  });

  it('distingue uno de varios', () => {
    expect([contar(1, 'paso', 'pasos'), contar(2, 'paso', 'pasos')]).toEqual(['1 paso', '2 pasos']);
  });
});
