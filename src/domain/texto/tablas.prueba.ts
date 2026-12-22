import { describe, expect, it } from 'vitest';
import { enEstrecho, esAncha, loMasLargo } from './tablas.ts';

describe('una tabla en un teléfono', () => {
  it('lo que no se parte es una palabra, o un código corto entero', () => {
    expect(loMasLargo([{ codigo: false, texto: 'la memoria  virtual' }])).toBe(7);
    expect(loMasLargo([{ codigo: true, texto: 'xor eax, eax' }])).toBe(12);
    expect(loMasLargo([])).toBe(0);
  });

  it('un código de más de 24 caracteres se parte por donde haga falta, y un guion también separa', () => {
    expect(loMasLargo([{ codigo: true, texto: 'gcc -std=c23 -O2 -Wall x.c' }])).toBe(0);
    expect(loMasLargo([{ codigo: false, texto: 'cliente-servidor' }])).toBe(8);
  });

  it('dos columnas caben hasta 34 letras contando el aire, y tres o más van en fichas', () => {
    expect(enEstrecho([10, 20])).toBe('cabe');
    expect(enEstrecho([11, 20])).toBe('fichas');
    expect(enEstrecho([1, 1, 1])).toBe('fichas');
    expect(enEstrecho([12])).toBe('cabe');
  });

  it('en una página ancha caben hasta 70 letras, contando el aire', () => {
    expect(esAncha([10, 20, 34])).toBe(false);
    expect(esAncha([10, 20, 35])).toBe(true);
    expect(esAncha([])).toBe(false);
  });
});
