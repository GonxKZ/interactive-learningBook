import { describe, expect, test } from 'vitest';
import { escritoDe } from './escrito.ts';

describe('escritoDe', () => {
  test.each([
    ['0,1', '0,1'],
    [0.1, '0,1'],
    [-2, '−2'],
    [-0, '−0'],
    [1e-45, '1e−45'],
    [Infinity, 'infinito'],
    [NaN, 'NaN'],
    [9007199254740991, '9007199254740991'],
  ])('%s se guarda como «%s»', (valor, escrito) => {
    expect(escritoDe(valor)).toBe(escrito);
  });

  test('un entero que JavaScript ya ha redondeado no sirve', () => {
    expect(escritoDe(9007199254740992)).toBeNull();
    expect(escritoDe(-(2 ** 63))).toBeNull();
  });
});
