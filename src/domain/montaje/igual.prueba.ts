import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { dicenLoMismo } from './igual.ts';

describe('dos trozos de montaje que dicen lo mismo', () => {
  const trozo = fc.jsonValue({ maxDepth: 3 });

  it('una copia dice lo mismo que el original', () => {
    fc.assert(fc.property(trozo, (uno) => dicenLoMismo(uno, structuredClone(uno))));
  });

  it('da igual por qué lado se compare, y solo coinciden si coinciden escritos', () => {
    fc.assert(
      fc.property(trozo, trozo, (a, b) => {
        expect(dicenLoMismo(a, b)).toBe(dicenLoMismo(b, a));
        if (dicenLoMismo(a, b)) expect(a).toEqual(b);
      }),
    );
  });

  it('ve un número, una clave de más y una clave que falta', () => {
    const caja = { id: 'chip', mide: [1, 2, 3], luz: 1 };
    expect(dicenLoMismo(caja, { id: 'chip', mide: [1, 2, 4], luz: 1 })).toBe(false);
    expect(dicenLoMismo(caja, { id: 'chip', mide: [1, 2, 3] })).toBe(false);
    expect(dicenLoMismo(caja, { id: 'chip', mide: [1, 2, 3], tono: 1 })).toBe(false);
    expect(dicenLoMismo({ luz: undefined }, { tono: undefined })).toBe(false);
    expect(dicenLoMismo({ copias: [] }, { copias: {} })).toBe(false);
    expect(dicenLoMismo(null, {})).toBe(false);
    expect(dicenLoMismo({}, null)).toBe(false);
  });

  it('de los bytes solo mira cuántos son: que han cambiado lo dice la edición', () => {
    const con = (bytes: readonly number[], edicion: number) => ({ luces: new Uint8Array(bytes), edicion });
    expect(dicenLoMismo(con([1, 2], 4), con([3, 4], 4))).toBe(true);
    expect(dicenLoMismo(con([1, 2], 4), con([1, 2], 5))).toBe(false);
    expect(dicenLoMismo(con([1, 2], 4), con([1, 2, 3], 4))).toBe(false);
    expect(dicenLoMismo({ luces: new Uint8Array(2) }, { luces: [0, 0] })).toBe(false);
    expect(dicenLoMismo({ luces: {} }, { luces: new Uint8Array(0) })).toBe(false);
  });
});
