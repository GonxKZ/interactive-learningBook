import { describe, expect, it } from 'vitest';
import { conMemoria } from './memoria.ts';

/** Una función que apunta cada vez que trabaja. */
function vigilada(maximo: number) {
  const calculadas: string[] = [];
  const pedir = conMemoria((clave) => {
    calculadas.push(clave);
    return clave.toUpperCase();
  }, maximo);
  return { pedir, calculadas };
}

describe('recordar lo último que se calculó', () => {
  it('lo que ya se pidió no se vuelve a calcular', () => {
    const { pedir, calculadas } = vigilada(2);
    expect([pedir('a'), pedir('b'), pedir('a')]).toEqual(['A', 'B', 'A']);
    expect(calculadas).toEqual(['a', 'b']);
  });

  it('si no cabe todo se olvida lo que hace más que no se pide', () => {
    const { pedir, calculadas } = vigilada(2);
    for (const clave of ['a', 'b', 'a', 'c', 'a', 'b']) pedir(clave);
    expect(calculadas).toEqual(['a', 'b', 'c', 'b']);
  });
});
