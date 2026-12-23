import { describe, expect, test } from 'vitest';
import { enCifras, enSuperindice, enSusCifras } from './cifras.ts';

describe('enCifras', () => {
  test.each([
    [0, '0'],
    [-0, '0'],
    [7, '7'],
    [-3, '−3'],
    [1024, '1024'],
    // Los enteros no se redondean: una dirección con una cifra menos es otra dirección.
    [1048577, '1\u202F048\u202F577'],
    [999999999999999, '999\u202F999\u202F999\u202F999\u202F999'],
    [1e15, '1 × 10¹⁵'],
    [2 ** 60, '1,153 × 10¹⁸'],
    [0.5, '0,5'],
    [1 / 3, '0,3333'],
    [2 / 3, '0,6667'],
    [-1.5, '−1,5'],
    [12.3456, '12,35'],
    // La mitad sube, aunque el número guardado se quede un pelo por debajo.
    [1.15 ** 2, '1,323'],
    [11.635, '11,64'],
    [1.005, '1,005'],
    [10666.666, '10\u202F667'],
    [123456789.5, '123\u202F456\u202F790'],
    [1234567890.5, '1,235 × 10⁹'],
    [0.0001, '0,0001'],
    [0.000123456, '0,0001235'],
    [0.00001, '1 × 10⁻⁵'],
    [-1.6e-19, '−1,6 × 10⁻¹⁹'],
    [Infinity, '∞'],
    [-Infinity, '−∞'],
    [NaN, 'no se puede calcular'],
  ])('%d es «%s»', (numero, escrito) => {
    expect(enCifras(numero)).toBe(escrito);
  });
});

test('el valor de un símbolo lleva los decimales de su paso, y ni uno de más', () => {
  expect(enSusCifras(0.077625, 6)).toBe('0,077625');
  expect(enSusCifras(0.5, 2)).toBe('0,5');
  expect(enSusCifras(-300, 0)).toBe('−300');
  expect(enSusCifras(93_824_992_247_824, 0)).toBe('93\u202F824\u202F992\u202F247\u202F824');
  expect(enSusCifras(3e-9, 9)).toBe('0,000000003');
  expect(enSusCifras(NaN, 2)).toBe('no se puede calcular');
});

test('enSuperindice', () => {
  expect(enSuperindice(1234567890)).toBe('¹²³⁴⁵⁶⁷⁸⁹⁰');
  expect(enSuperindice(-19)).toBe('⁻¹⁹');
  expect(enSuperindice(0)).toBe('⁰');
});
