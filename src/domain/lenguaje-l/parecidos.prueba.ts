import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { distancia, enL, masParecido } from './parecidos.ts';

const palabra = fc.string({ unit: fc.constantFrom('a', 'b', 'c', 'ñ'), maxLength: 6 });

describe('la distancia entre dos palabras', () => {
  it.each([
    ['', '', 0],
    ['', 'abc', 3],
    ['casa', 'casa', 0],
    ['casa', 'cosa', 1],
    ['casa', 'casas', 1],
    ['casa', 'asa', 1],
    ['casa', 'csaa', 1],
    ['abcd', 'badc', 2],
    ['ca', 'abc', 3],
    ['gato', 'perro', 4],
    ['aab', 'baa', 2],
    ['ab', 'ba', 1],
  ])('entre «%s» y «%s» es %d', (a, b, cuanta) => {
    expect(distancia(a, b)).toBe(cuanta);
  });

  test.prop([palabra, palabra])('es la misma en los dos sentidos y solo es cero si son iguales', (a, b) => {
    expect(distancia(a, b)).toBe(distancia(b, a));
    expect(distancia(a, b) === 0).toBe(a === b);
    expect(distancia(a, b)).toBeLessThanOrEqual(Math.max(a.length, b.length));
    expect(distancia(a, b)).toBeGreaterThanOrEqual(Math.abs(a.length - b.length));
  });
});

describe('el nombre más parecido', () => {
  it('admite una letra distinta por cada tres, sin contar tildes ni mayúsculas', () => {
    expect(masParecido('escirbe', ['texto', 'escribe'])).toBe('escribe');
    expect(masParecido('raíz', ['raiz'])).toBe('raiz');
    expect(masParecido('Ladó', ['lado'])).toBe('lado');
    expect(masParecido('ab', ['ac'])).toBeNull();
    expect(masParecido('abc', ['abd'])).toBe('abd');
    expect(masParecido('abc', ['ade'])).toBeNull();
    expect(masParecido('abcdef', ['abcdxy'])).toBe('abcdxy');
  });

  it('elige el más cercano y, entre iguales, el primero', () => {
    expect(masParecido('suma', ['sumar', 'Suma', 'summa'])).toBe('Suma');
    expect(masParecido('suma', ['sumar', 'sumas'])).toBe('sumar');
  });

  it('no propone la misma palabra', () => {
    expect(masParecido('suma', ['suma'])).toBeNull();
    expect(masParecido('suma', [])).toBeNull();
  });
});

describe('las palabras de otros lenguajes', () => {
  it.each([
    ['si', 'if'],
    ['sino', 'else'],
    ['sino si', 'elif'],
    ['para', 'for'],
    ['en', 'in'],
    ['sea', 'let const auto'],
    ['fn', 'function def fun'],
    ['estructura', 'struct class'],
    ['devuelve', 'return'],
    ['cierto', 'true verdadero'],
    ['falso', 'false'],
    ['y', 'and'],
    ['o', 'or'],
    ['no', 'not'],
    ['escribe', 'print println printf'],
    ['raiz', 'sqrt'],
    ['suelo', 'floor'],
    ['texto', 'str'],
    ['Ent', 'int long'],
    ['Num', 'float double'],
    ['Bool', 'bool'],
    ['Texto', 'string String'],
    ['Nada', 'void'],
  ])('`%s` es lo que en otros se escribe %s', (deL, otras) => {
    for (const otra of otras.split(' ')) expect(enL(otra)).toBe(deL);
  });

  it('no traducen lo que ya es de L', () => {
    expect(enL('si')).toBeNull();
    expect(enL('')).toBeNull();
  });
});
