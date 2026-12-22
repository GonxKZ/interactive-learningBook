import { describe, expect, it } from 'vitest';
import { Escritor, Lector } from './bytes.ts';

const escribir = (...numeros: readonly number[]): Uint8Array => {
  const escritor = new Escritor();
  for (const numero of numeros) escritor.natural(numero);
  return escritor.terminar();
};
const cortado = (): Error => new Error('cortado');

describe('números en pocos bytes', () => {
  it.each([
    [0, [0]],
    [1, [1]],
    [127, [0x7f]],
    [128, [0x80, 1]],
    [300, [0xac, 2]],
    [16_383, [0xff, 0x7f]],
    [16_384, [0x80, 0x80, 1]],
  ] as const)('%i se escribe %j', (numero, bytes) => {
    expect([...escribir(numero)]).toEqual(bytes);
  });

  it('se leen uno detrás de otro, también los que no caben en 32 cifras binarias', () => {
    const numeros = [5, 0, 128, 70_000, 2 ** 40 + 3, 1];
    const lector = new Lector(escribir(...numeros), cortado);
    expect(numeros.map(() => lector.natural())).toEqual(numeros);
    expect(lector.quedan).toBe(0);
  });

  it('dice cuántos bytes quedan', () => {
    const lector = new Lector(escribir(300, 1), cortado);
    expect(lector.quedan).toBe(3);
    lector.natural();
    expect(lector.quedan).toBe(1);
  });

  it('si se acaban a mitad de un número, da el error de quien lee', () => {
    expect(() => new Lector(Uint8Array.of(0x80), cortado).natural()).toThrow('cortado');
    expect(() => new Lector(new Uint8Array(), cortado).natural()).toThrow('cortado');
  });
});
