import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  PARECIDOS_MAXIMOS,
  buscadorDeParecidos,
  distancia,
  enL,
  masParecido,
  reservadaParecida,
} from './parecidos.ts';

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

  test.prop([palabra, palabra, fc.integer({ min: 1, max: 6 })])(
    'con un tope da lo mismo hasta que llega a él',
    (a, b, tope) => {
      expect(Math.min(distancia(a, b, tope), tope)).toBe(Math.min(distancia(a, b), tope));
    },
  );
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

  it('por larga que sea la palabra, admite cinco letras distintas como mucho', () => {
    const larga = 'a'.repeat(30);
    expect(masParecido(larga, [`${'b'.repeat(5)}${'a'.repeat(25)}`])).toBe('bbbbbaaaaaaaaaaaaaaaaaaaaaaaaa');
    expect(masParecido(larga, [`${'b'.repeat(6)}${'a'.repeat(24)}`])).toBeNull();
  });

  it('no propone la misma palabra', () => {
    expect(masParecido('suma', ['suma'])).toBeNull();
    expect(masParecido('suma', [])).toBeNull();
  });
});

describe('buscar muchos parecidos', () => {
  it('deja de buscar al llegar al máximo', () => {
    const parecido = buscadorDeParecidos();
    const encontrados = Array.from({ length: PARECIDOS_MAXIMOS + 2 }, () => parecido('sumaa', ['suma']));
    expect(encontrados).toEqual([...Array.from({ length: PARECIDOS_MAXIMOS }, () => 'suma'), null, null]);
  });
});

describe('las palabras de L a medias o mal escritas', () => {
  it.each([
    ['devuel', 'devuelve'],
    ['devulve', 'devuelve'],
    ['estruct', 'estructura'],
    ['fnn', 'fn'],
    ['pra', 'para'],
    ['sí', 'si'],
    ['Si', 'si'],
    ['dev', 'devuelve'],
    ['de', null],
    ['d', null],
    ['zeta', null],
    ['si', null],
  ])('`%s` se parece a %s', (escrita, reservada) => {
    expect(reservadaParecida(escrita)).toBe(reservada);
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
    ['fn', 'function def fun func función funcion'],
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
