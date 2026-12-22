import { describe, expect, it } from 'vitest';
import { escribirMetros } from './metros.ts';

describe('el tamaño de una lámina', () => {
  it.each([
    [1500, '1,5 km'],
    [2, '2 m'],
    [0.5, '50 cm'],
    [0.0012, '1,2 mm'],
    [3.2e-5, '32 µm'],
    [5e-9, '5 nm'],
    [1e-12, '0,001 nm'],
  ])('%s m se escribe «%s»', (metros, texto) => {
    expect(escribirMetros(metros)).toBe(texto);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('rechaza %s', (metros) => {
    expect(() => escribirMetros(metros)).toThrow(RangeError);
  });
});
