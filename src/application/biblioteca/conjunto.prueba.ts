import { describe, expect, it } from 'vitest';
import {
  conjuntoCon,
  contiene,
  cruzar,
  cuantos,
  cuantosEnComun,
  cuantosEnComunSin,
  cubiertas,
  interseccion,
  lleno,
  posicionesDe,
  sin,
  union,
  vacio,
} from './conjunto.ts';

describe('conjuntos de posiciones', () => {
  it('guarda cada posición en su bit, también en los bordes de cada palabra', () => {
    const conjunto = conjuntoCon(70, [69, 0, 32, 31]);
    expect(posicionesDe(conjunto)).toEqual([0, 31, 32, 69]);
    expect(cuantos(conjunto)).toBe(4);
    expect(contiene(conjunto, 31)).toBe(true);
    expect(contiene(conjunto, 30)).toBe(false);
    expect(contiene(conjunto, 33)).toBe(false);
  });

  it('una posición repetida cuenta una vez', () => {
    expect(cuantos(conjuntoCon(10, [3, 3, 3]))).toBe(1);
  });

  it('lleno tiene exactamente el tamaño pedido, aunque no llene la última palabra', () => {
    expect(cuantos(lleno(33))).toBe(33);
    expect(contiene(lleno(33), 32)).toBe(true);
    expect(contiene(lleno(33), 33)).toBe(false);
    expect(cuantos(lleno(64))).toBe(64);
    expect(cuantos(lleno(31))).toBe(31);
    expect(cuantos(lleno(0))).toBe(0);
    expect(cuantos(vacio(100))).toBe(0);
  });

  it('cuenta bien una palabra entera y la última posición posible', () => {
    expect(
      cuantos(
        conjuntoCon(
          32,
          Array.from({ length: 32 }, (_, i) => i),
        ),
      ),
    ).toBe(32);
    expect(posicionesDe(conjuntoCon(1_840, [1_839]))).toEqual([1_839]);
  });

  it('cruza, junta y resta', () => {
    const a = conjuntoCon(40, [1, 5, 33, 39]);
    const b = conjuntoCon(40, [5, 6, 39]);
    expect(posicionesDe(interseccion(a, b))).toEqual([5, 39]);
    expect(posicionesDe(union(a, b))).toEqual([1, 5, 6, 33, 39]);
    expect(posicionesDe(sin(a, b))).toEqual([1, 33]);
  });

  it('no modifica los conjuntos que recibe', () => {
    const a = conjuntoCon(40, [1, 5]);
    const b = conjuntoCon(40, [5, 6]);
    interseccion(a, b);
    union(a, b);
    sin(a, b);
    expect(posicionesDe(a)).toEqual([1, 5]);
    expect(posicionesDe(b)).toEqual([5, 6]);
  });

  it('cuenta lo que tienen en común sin crear conjuntos nuevos', () => {
    const a = conjuntoCon(70, [1, 5, 33, 39, 69]);
    const b = conjuntoCon(70, [5, 6, 39, 69]);
    const c = conjuntoCon(70, [39]);
    expect(cuantosEnComun(a, b)).toBe(3);
    expect(cuantosEnComunSin(a, b, c)).toBe(2);
    expect(cuantosEnComun(a, vacio(70))).toBe(0);
  });

  it('cruza muchos conjuntos de una vez; sin ninguno, queda el universo', () => {
    const a = conjuntoCon(40, [1, 5, 33, 39]);
    const b = conjuntoCon(40, [5, 6, 33, 39]);
    const c = conjuntoCon(40, [0, 33, 39]);
    expect(posicionesDe(cruzar([a, b, c], 40))).toEqual([33, 39]);
    expect(posicionesDe(cruzar([], 3))).toEqual([0, 1, 2]);
    expect(posicionesDe(a)).toEqual([1, 5, 33, 39]);
  });

  it('dice qué está en alguna de las opciones y qué en dos o más', () => {
    const { alMenosUna, alMenosDos } = cubiertas(
      [conjuntoCon(40, [1, 2, 3]), conjuntoCon(40, [3, 4, 33]), conjuntoCon(40, [3, 33, 39])],
      40,
    );
    expect(posicionesDe(alMenosUna)).toEqual([1, 2, 3, 4, 33, 39]);
    expect(posicionesDe(alMenosDos)).toEqual([3, 33]);
    expect(posicionesDe(cubiertas([], 40).alMenosUna)).toEqual([]);
  });

  it('rechaza posiciones fuera del tamaño y conjuntos de tamaños distintos', () => {
    expect(() => conjuntoCon(10, [10])).toThrow('La posición 10 no cabe en un conjunto de 10');
    expect(() => conjuntoCon(10, [-1])).toThrow(RangeError);
    expect(() => conjuntoCon(10, [2.5])).toThrow(RangeError);
    expect(() => interseccion(vacio(10), vacio(40))).toThrow(
      'No se pueden combinar conjuntos de 1 y 2 palabras',
    );
    expect(() => union(vacio(40), vacio(70))).toThrow(RangeError);
    expect(() => sin(vacio(70), vacio(10))).toThrow(RangeError);
    expect(() => vacio(-1)).toThrow('Tamaño de conjunto no válido: -1');
  });

  it('tampoco cuenta ni cruza conjuntos de tamaños distintos', () => {
    expect(() => cuantosEnComun(vacio(10), vacio(40))).toThrow(RangeError);
    expect(() => cuantosEnComunSin(vacio(10), vacio(10), vacio(40))).toThrow(RangeError);
    expect(() => cruzar([vacio(10), vacio(40)], 10)).toThrow(RangeError);
    expect(() => cubiertas([vacio(10)], 40)).toThrow(RangeError);
  });
});
