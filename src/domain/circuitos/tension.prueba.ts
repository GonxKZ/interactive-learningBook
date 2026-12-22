import { describe, expect, it } from 'vitest';
import { voltios } from './tension.ts';

describe('voltios', () => {
  it.each([
    [3300, '3,3 V'],
    [0, '0 V'],
    [2000, '2 V'],
    [367, '0,367 V'],
    [-50, '−0,05 V'],
  ])('%i milivoltios se escriben %s', (mv, texto) => {
    expect(voltios(mv)).toBe(texto);
  });
});
