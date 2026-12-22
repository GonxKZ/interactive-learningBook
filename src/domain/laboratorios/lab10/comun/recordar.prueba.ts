import { describe, expect, it, vi } from 'vitest';
import { recordar, unaVezPorObjeto } from './recordar.ts';

describe('recordar', () => {
  it('no vuelve a calcular lo que ya sabe', () => {
    const calcular = vi.fn((a: number, b: number) => ({ suma: a + b }));
    const sumar = recordar((a, b) => `${a} ${b}`, calcular);
    const primera = sumar(1, 2);
    expect(primera).toEqual({ suma: 3 });
    expect(sumar(1, 2)).toBe(primera);
    expect(sumar(2, 1)).not.toBe(primera);
    expect(calcular).toHaveBeenCalledTimes(2);
  });

  it('al llenarse, olvida lo que supo primero', () => {
    const calcular = vi.fn((n: number) => ({ n }));
    const dar = recordar(String, calcular, 2);
    dar(1);
    dar(2);
    dar(3);
    expect(calcular).toHaveBeenCalledTimes(3);
    dar(2);
    dar(3);
    expect(calcular).toHaveBeenCalledTimes(3);
    dar(1);
    expect(calcular).toHaveBeenCalledTimes(4);
  });
});

describe('una vez por objeto', () => {
  it('distingue los objetos por quiénes son y no por lo que tienen', () => {
    const calcular = vi.fn(({ n }: { readonly n: number }) => [n]);
    const dar = unaVezPorObjeto(calcular);
    const objeto = { n: 1 };
    expect(dar(objeto)).toEqual([1]);
    expect(dar(objeto)).toBe(dar(objeto));
    dar({ n: 1 });
    expect(calcular).toHaveBeenCalledTimes(2);
  });
});
