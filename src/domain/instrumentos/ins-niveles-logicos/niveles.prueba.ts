import { describe, expect, it } from 'vitest';
import { emitir, leer, margenDe } from './niveles.ts';

describe('con dos niveles, las cifras del TM4C123', () => {
  it('una salida garantiza 0,4 V para el 0 y 2,4 V para el 1', () => {
    expect([emitir(2, 0), emitir(2, 1)]).toEqual([400, 2400]);
  });

  it.each([
    [0, 0],
    [1300, 0],
    [1301, null],
    [1999, null],
    [2000, 1],
    [3300, 1],
  ])('una entrada lee %i mV como %s', (mv, simbolo) => {
    expect(leer(2, mv)).toBe(simbolo);
  });

  it('el margen es el menor de los dos: 0,4 V, del lado del 1', () => {
    expect(margenDe(2)).toBe(400);
  });
});

describe('con más niveles', () => {
  it('se reparten la misma tensión y se lee el más cercano', () => {
    expect([0, 3, 9].map((simbolo) => emitir(10, simbolo))).toEqual([0, 1100, 3300]);
    expect(leer(10, 1100 + 183)).toBe(3);
    expect(leer(10, 1100 + 184)).toBe(4);
    expect(leer(4, 3300)).toBe(3);
  });

  it('cuantos más niveles, menos margen', () => {
    expect([3, 4, 10].map(margenDe)).toEqual([824, 549, 182]);
  });

  it('cualquier ruido que quepa en el margen se quita entero', () => {
    for (let niveles = 2; niveles <= 10; niveles += 1) {
      const margen = margenDe(niveles);
      for (let simbolo = 0; simbolo < niveles; simbolo += 1) {
        for (const ruido of [-margen, 0, margen])
          expect(leer(niveles, Math.max(0, Math.min(3300, emitir(niveles, simbolo) + ruido)))).toBe(simbolo);
      }
    }
  });
});
