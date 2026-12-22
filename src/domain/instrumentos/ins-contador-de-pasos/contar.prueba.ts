import { describe, expect, it } from 'vitest';
import { contar, prepararLista, suelo, tope } from './contar.ts';
import type { Algoritmo, Entrada } from './contar.ts';

const con = (algoritmo: Algoritmo, entrada: Entrada, n: number): number =>
  contar({ algoritmo, entrada, semilla: 7 }, n);

describe('las listas', () => {
  it('en orden y al revés', () => {
    expect(prepararLista('en-orden', 5, 7)).toEqual([0, 1, 2, 3, 4]);
    expect(prepararLista('al-reves', 5, 7)).toEqual([4, 3, 2, 1, 0]);
  });

  it('al azar tiene los mismos números en otro orden, siempre el mismo para la misma semilla', () => {
    const lista = prepararLista('al-azar', 40, 7);
    expect(lista.toSorted((a, b) => a - b)).toEqual(prepararLista('en-orden', 40, 7));
    expect(lista).not.toEqual(prepararLista('en-orden', 40, 7));
    expect(prepararLista('al-azar', 40, 7)).toEqual(lista);
    expect(prepararLista('al-azar', 40, 8)).not.toEqual(lista);
  });
});

describe('buscar uno que no está', () => {
  it('de uno en uno los mira todos', () => {
    expect(con('uno-a-uno', 'en-orden', 1000)).toBe(1000);
  });

  it('por mitades, los mismos que el programa del capítulo', () => {
    expect([1, 32, 1024, 32_768].map((n) => con('por-mitades', 'en-orden', n))).toEqual([1, 6, 11, 16]);
  });
});

describe('ordenar', () => {
  it('por inserción, según cómo venga la lista', () => {
    expect(con('insercion', 'en-orden', 1000)).toBe(999);
    expect(con('insercion', 'al-reves', 1000)).toBe(499_500);
    const alAzar = con('insercion', 'al-azar', 1000);
    expect(alAzar).toBeGreaterThan(220_000);
    expect(alAzar).toBeLessThan(280_000);
  });

  it('por mezcla, en orden hace la mitad larga que al azar', () => {
    // Con 8 en orden, cada mezcla se acaba al gastar la primera mitad: 4·1 + 2·2 + 1·4.
    expect(con('mezcla', 'en-orden', 8)).toBe(12);
    expect(con('mezcla', 'en-orden', 1024)).toBe(5120);
    expect(con('mezcla', 'al-azar', 1024)).toBeGreaterThan(8500);
    expect(con('mezcla', 'al-azar', 1024)).toBeLessThan(10_240);
  });
});

describe('Fibonacci', () => {
  it('la definición hace las llamadas que ha contado el programa en C', () => {
    expect([5, 10, 15, 20, 25].map((n) => con('fib-recursiva', 'en-orden', n))).toEqual([
      15, 177, 1973, 21_891, 242_785,
    ]);
  });

  it('con la tabla, una suma por número a partir del segundo', () => {
    expect([1, 2, 5, 40].map((n) => con('fib-con-tabla', 'en-orden', n))).toEqual([0, 1, 4, 39]);
  });
});

describe('los topes', () => {
  it('se dicen con una fórmula', () => {
    expect(tope({ algoritmo: 'uno-a-uno', entrada: 'en-orden' }, 100)).toBe(100);
    expect(tope({ algoritmo: 'por-mitades', entrada: 'en-orden' }, 100)).toBe(7);
    expect(tope({ algoritmo: 'insercion', entrada: 'en-orden' }, 100)).toBe(99);
    expect(tope({ algoritmo: 'insercion', entrada: 'al-azar' }, 100)).toBe(4950);
    expect(tope({ algoritmo: 'mezcla', entrada: 'al-azar' }, 100)).toBe(700);
    expect(tope({ algoritmo: 'fib-recursiva', entrada: 'en-orden' }, 10)).toBe(177);
    expect(tope({ algoritmo: 'fib-con-tabla', entrada: 'en-orden' }, 10)).toBe(9);
  });

  it('por abajo también hay uno', () => {
    expect(suelo({ algoritmo: 'insercion', entrada: 'al-azar' }, 100)).toBe(99);
    expect(suelo({ algoritmo: 'insercion', entrada: 'al-reves' }, 100)).toBe(4950);
    expect(suelo({ algoritmo: 'mezcla', entrada: 'al-azar' }, 100)).toBe(316);
    expect(suelo({ algoritmo: 'uno-a-uno', entrada: 'en-orden' }, 100)).toBe(100);
  });
});
