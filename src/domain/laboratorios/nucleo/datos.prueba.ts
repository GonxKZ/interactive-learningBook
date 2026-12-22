import { describe, expect, it } from 'vitest';
import { mismoDato } from './datos.ts';

describe('dos datos planos iguales', () => {
  it('tienen lo mismo en el mismo sitio, aunque las propiedades se escribieran en otro orden', () => {
    expect(mismoDato({ a: 1, b: [1, { c: 'x' }] }, { b: [1, { c: 'x' }], a: 1 })).toBe(true);
    expect(mismoDato([], [])).toBe(true);
    expect(mismoDato(null, null)).toBe(true);
    const sinPrototipo: unknown = Object.create(null);
    expect(mismoDato(sinPrototipo, {})).toBe(true);
  });

  it('distinguen NaN, los infinitos y el cero negativo, como Object.is', () => {
    expect(mismoDato({ x: Number.NaN }, { x: Number.NaN })).toBe(true);
    expect(mismoDato({ x: Number.POSITIVE_INFINITY }, { x: Number.NaN })).toBe(false);
    expect(mismoDato(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY)).toBe(false);
    expect(mismoDato(0, -0)).toBe(false);
    expect(mismoDato(1n, 1n)).toBe(true);
    expect(mismoDato(1n, 1)).toBe(false);
  });

  it('no confunden una lista con un objeto, ni a ninguno de los dos con null', () => {
    expect(mismoDato([1], { 0: 1 })).toBe(false);
    expect(mismoDato({ 0: 1 }, [1])).toBe(false);
    expect(mismoDato(null, {})).toBe(false);
    expect(mismoDato({}, null)).toBe(false);
    expect(mismoDato([], null)).toBe(false);
    expect(mismoDato('1', 1)).toBe(false);
  });

  it('lo miran todo: la longitud, cada propiedad y lo que hay dentro', () => {
    expect(mismoDato([1, 2], [1])).toBe(false);
    expect(mismoDato([1, 2], [1, 3])).toBe(false);
    expect(mismoDato({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(mismoDato({ a: 1, b: 2 }, { a: 1, c: 2 })).toBe(false);
    expect(mismoDato({ a: { b: [1] } }, { a: { b: [2] } })).toBe(false);
  });

  it('un hueco de una lista vale lo mismo que indefinido, y nada más', () => {
    const conHueco = Object.assign([1], { length: 3, 2: 3 });
    expect(mismoDato(conHueco, [1, undefined, 3])).toBe(true);
    expect(mismoDato(conHueco, [1, 2, 3])).toBe(false);
    expect(mismoDato([1, 2, 3], conHueco)).toBe(false);
  });

  it('lo que no es un dato plano solo es igual a sí mismo', () => {
    const mapa = new Map([[1, 2]]);
    expect(mismoDato(mapa, mapa)).toBe(true);
    expect(mismoDato(new Map([[1, 2]]), new Map([[1, 3]]))).toBe(false);
    expect(mismoDato(new Set([1]), {})).toBe(false);
  });
});
