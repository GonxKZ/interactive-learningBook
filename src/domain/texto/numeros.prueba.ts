import { describe, expect, it } from 'vitest';
import { alrededorDeLosNumeros, enteroLeido, escritor, numeroEscrito } from './numeros.ts';

describe('un número escrito', () => {
  it.each([
    [0, '0'],
    [7, '7'],
    [1840, '1840'],
    [9999, '9999'],
    [10_000, '10\u202F000'],
    [16_384, '16\u202F384'],
    [1_234_567, '1\u202F234\u202F567'],
  ])('junta hasta cuatro cifras y separa desde cinco: %d', (numero, escrito) => {
    expect(numeroEscrito(numero)).toBe(escrito);
  });

  it('lleva coma decimal y no pierde ningún decimal', () => {
    expect(numeroEscrito(0.1)).toBe('0,1');
    expect(numeroEscrito(12_345.678)).toBe('12\u202F345,678');
    expect(numeroEscrito(5e-9)).toBe('0,000000005');
  });

  it('lleva el signo menos, que es más largo que el guion', () => {
    expect(numeroEscrito(-2_147_483_648)).toBe('−2\u202F147\u202F483\u202F648');
  });

  it('escribe enteros de 64 bits sin redondear', () => {
    expect(numeroEscrito(18_446_744_073_709_551_615n)).toBe(
      '18\u202F446\u202F744\u202F073\u202F709\u202F551\u202F615',
    );
  });

  it('no escribe un cero negativo', () => {
    expect(numeroEscrito(-0)).toBe('0');
    expect(escritor({ maximumFractionDigits: 1 })(-0.04)).toBe('0');
  });

  it('redondea solo si se le pide', () => {
    expect(escritor({ maximumFractionDigits: 1 })(12_345.678)).toBe('12\u202F345,7');
    expect(escritor({ maximumSignificantDigits: 3 })(12_345)).toBe('12\u202F300');
    expect(escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 })(1.5)).toBe('1,50');
  });

  it.each([NaN, Infinity, -Infinity])('no escribe lo que no es un número: %d', (numero) => {
    expect(() => numeroEscrito(numero)).toThrow(RangeError);
  });
});

describe('un entero escrito a mano', () => {
  it.each([
    ['80', 80n],
    [' 1 634 ', 1634n],
    ['16\u202F384', 16_384n],
    ['−5', -5n],
    ['-5', -5n],
    ['+5', 5n],
    ['18446744073709551615', 18_446_744_073_709_551_615n],
  ])('se lee «%s»', (escrito, entero) => {
    expect(enteroLeido(escrito)).toBe(entero);
  });

  it.each(['', ' ', '1,5', '1.634', '0x50', 'cinco', '−', '5−'])('«%s» no es un entero', (escrito) => {
    expect(enteroLeido(escrito)).toBeNull();
  });
});

describe('lo que hay alrededor de los números de una frase', () => {
  it.each([
    ['De 1071 y 462 a 21', 2, ['De ', ' y ', ' a 21']],
    ['De −4181 y 12\u202F765 a −1', 2, ['De ', ' y ', ' a −1']],
    ['12 veces', 1, ['', ' veces']],
    ['De 5 a 7', 2, ['De ', ' a ', '']],
    ['Sin números', 0, ['Sin números']],
  ])('en «%s», con %d', (frase, cuantos, trozos) => {
    expect(alrededorDeLosNumeros(frase, cuantos)).toEqual(trozos);
  });

  it('si hay menos números de los que se piden, lo dice', () => {
    expect(() => alrededorDeLosNumeros('De 5 a nada', 2)).toThrow('no hay 2 números');
  });
});
