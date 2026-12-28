import { expect, it } from 'vitest';
import { enLaRegla, MARCAS } from './regla.ts';

it('las marcas caen a la misma distancia unas de otras, de un borde al otro', () => {
  MARCAS.forEach((pasos, lugar) => {
    expect(enLaRegla(pasos)).toBeCloseTo(lugar / (MARCAS.length - 1), 10);
  });
});

it('lo que no cabe se queda en el borde', () => {
  expect([0, 2_000_000].map(enLaRegla)).toEqual([0, 1]);
});

it('quien se pasa del límite por poco queda a su derecha', () => {
  expect(enLaRegla(1002)).toBeGreaterThan(enLaRegla(1000));
});
