import { describe, expect, it } from 'vitest';
import { arco, enLaEsfera } from './esfera.ts';

const redondo = ([x, y]: readonly [number, number]): readonly [number, number] => [
  Math.round(x),
  Math.round(y),
];

describe('la esfera', () => {
  it('va de la izquierda a la derecha por arriba', () => {
    expect([0, 0.5, 1].map((parte) => redondo(enLaEsfera(parte, 20)))).toEqual([
      [4, 24],
      [24, 4],
      [44, 24],
    ]);
  });

  it('no se sale de media vuelta, tarde lo que tarde una lectura', () => {
    expect(enLaEsfera(3)).toEqual(enLaEsfera(1));
    expect(enLaEsfera(-1)).toEqual(enLaEsfera(0));
  });

  it('un arco une sus dos puntos', () => {
    expect(arco(0, 0.5, 20)).toBe('M4.0 24.0A20 20 0 0 1 24.0 4.0');
  });
});
