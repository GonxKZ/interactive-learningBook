import { describe, expect, it } from 'vitest';
import { vidaDe } from './vida.ts';

const pasos = [
  { probadas: [3, 4], quedan: [1, 2, 3, 4] },
  { probadas: [1, 2], quedan: [1, 2] },
  { probadas: [2], quedan: [1, 2] },
  { probadas: [1], quedan: [1, 2] },
];

describe('la vida de una línea', () => {
  it('se corta donde se probó sin ella, y sigue si vuelve', () => {
    expect(vidaDe(1, pasos)).toEqual({ esta: 'M1 0H2V1H1zM3 0H4V1H3z', vuelve: 'M0 0H1V1H0zM2 0H3V1H2z' });
    expect(vidaDe(2, pasos)).toEqual({ esta: 'M1 0H3V1H1z', vuelve: 'M0 0H1V1H0zM3 0H4V1H3z' });
  });

  it('se acaba cuando se va', () => {
    expect(vidaDe(3, pasos)).toEqual({ esta: 'M0 0H1V1H0z', vuelve: '' });
  });

  it('antes de la primera prueba no hay nada', () => {
    expect(vidaDe(1, [])).toEqual({ esta: '', vuelve: '' });
  });
});
