import { describe, expect, it, vi } from 'vitest';
import { recordar, recordarJuntoA } from './memoria.ts';

describe('recordar', () => {
  it('calcula una sola vez cada entrada', () => {
    const doble = vi.fn((n: number) => ({ valor: 2 * n }));
    const recordado = recordar(doble, (n) => n, 10);
    expect(recordado(3)).toEqual({ valor: 6 });
    expect(recordado(3)).toBe(recordado(3));
    expect(doble).toHaveBeenCalledTimes(1);
  });

  it('recuerda también un resultado vacío', () => {
    const nada = vi.fn((_: number) => undefined);
    const recordado = recordar(nada, (n) => n, 10);
    recordado(1);
    recordado(1);
    expect(nada).toHaveBeenCalledTimes(1);
  });

  it('cuando se llena lo olvida todo y sigue dando lo mismo', () => {
    const igual = vi.fn((n: number) => n);
    const recordado = recordar(igual, (n) => n, 2);
    recordado(1);
    recordado(2);
    recordado(1);
    expect(igual).toHaveBeenCalledTimes(2);
    recordado(3);
    recordado(3);
    expect(igual).toHaveBeenCalledTimes(3);
    expect(recordado(1)).toBe(1);
    expect(igual).toHaveBeenCalledTimes(4);
  });
});

describe('recordarJuntoA', () => {
  it('calcula una vez por objeto, aunque dos objetos sean iguales', () => {
    const suma = vi.fn(({ a }: { readonly a: number }) => a + 1);
    const recordada = recordarJuntoA(suma);
    const uno = { a: 1 };
    expect(recordada(uno)).toBe(2);
    expect(recordada(uno)).toBe(2);
    expect(suma).toHaveBeenCalledTimes(1);
    expect(recordada({ a: 1 })).toBe(2);
    expect(suma).toHaveBeenCalledTimes(2);
  });

  it('recuerda también un resultado vacío', () => {
    const nada = vi.fn((_: object) => undefined);
    const recordada = recordarJuntoA(nada);
    const uno = {};
    recordada(uno);
    recordada(uno);
    expect(nada).toHaveBeenCalledTimes(1);
  });
});
