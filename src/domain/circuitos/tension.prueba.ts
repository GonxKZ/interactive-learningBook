import { describe, expect, it, vi } from 'vitest';
import { numeroEscrito } from '../texto/numeros.ts';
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

  it('escribe cada tensión una sola vez, por muchas que sean iguales', () => {
    vi.mocked(numeroEscrito).mockClear();
    expect([voltios(1234), voltios(1234), voltios(1234)]).toEqual(['1,234 V', '1,234 V', '1,234 V']);
    expect(numeroEscrito).toHaveBeenCalledTimes(1);
  });
});
