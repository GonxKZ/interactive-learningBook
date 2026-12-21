import { describe, expect, it, vi } from 'vitest';
import { recordar } from './memoria.ts';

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

  it('cuando se llena suelta el más antiguo y conserva los demás', () => {
    const igual = vi.fn((n: number) => n);
    const recordado = recordar(igual, (n) => n, 2);
    recordado(1);
    recordado(2);
    recordado(3);
    expect(igual).toHaveBeenCalledTimes(3);
    recordado(2);
    recordado(3);
    expect(igual).toHaveBeenCalledTimes(3);
    recordado(1);
    expect(igual).toHaveBeenCalledTimes(4);
  });
});
