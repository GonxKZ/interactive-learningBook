import { describe, expect, it, vi } from 'vitest';
import * as numeros from '../texto/numeros.ts';
import { voltios } from './tension.ts';

vi.mock('../texto/numeros.ts', { spy: true });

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

  it('una tensión que ya se ha escrito no se vuelve a componer', () => {
    const veces = vi.mocked(numeros.numeroEscrito);
    veces.mockClear();
    expect([1234, 1234, 1235, 1234].map(voltios)).toEqual(['1,234 V', '1,234 V', '1,235 V', '1,234 V']);
    expect(veces.mock.calls).toEqual([[1.234], [1.235]]);
  });
});
