import { describe, expect, it } from 'vitest';
import { vidaDe } from './vida.ts';

const pasos = [
  { probadas: [3, 4], quedan: [1, 2, 3, 4] },
  { probadas: [1, 2], quedan: [1, 2] },
  { probadas: [2], quedan: [1, 2] },
  { probadas: [1], quedan: [1, 2] },
];

describe('la vida de una línea', () => {
  it('se apuntan las pruebas en las que se fue y volvió', () => {
    expect(vidaDe(1, pasos)).toEqual({ vuelve: [0, 2], seVa: null });
    expect(vidaDe(2, pasos)).toEqual({ vuelve: [0, 3], seVa: null });
  });

  it('se acaba en la prueba que se la lleva', () => {
    expect(vidaDe(3, pasos)).toEqual({ vuelve: [], seVa: 1 });
  });

  it('antes de la primera prueba no hay nada', () => {
    expect(vidaDe(1, [])).toEqual({ vuelve: [], seVa: null });
  });
});
