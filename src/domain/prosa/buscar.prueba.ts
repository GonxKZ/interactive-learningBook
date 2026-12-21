import { describe, expect, it } from 'vitest';
import { pares } from './buscar.ts';

describe('pares', () => {
  it('da cada elemento con el siguiente', () => {
    expect(pares(['a', 'b', 'c'])).toEqual([
      ['a', 'b'],
      ['b', 'c'],
    ]);
  });

  it('con menos de dos elementos no hay pares', () => {
    expect(pares([])).toEqual([]);
    expect(pares(['a'])).toEqual([]);
  });
});
