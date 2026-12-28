import { describe, expect, it } from 'vitest';
import { emitir, leer, margenDe, zonasDe } from './niveles.ts';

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

describe('las zonas de tensión en las que se lee cada símbolo', () => {
  it('con dos niveles hay tres, y en la de en medio no se promete nada', () => {
    expect(zonasDe(2)).toEqual([
      { simbolo: 0, desde: 0, hasta: 1300 },
      { simbolo: null, desde: 1301, hasta: 1999 },
      { simbolo: 1, desde: 2000, hasta: 3300 },
    ]);
  });

  it('entre todas ocupan la alimentación entera, y en cada una se lee lo que dice', () => {
    for (let niveles = 2; niveles <= 10; niveles += 1) {
      const leidos = zonasDe(niveles).flatMap(({ simbolo, desde, hasta }) =>
        Array.from({ length: hasta - desde + 1 }, () => simbolo),
      );
      expect(leidos).toEqual(Array.from({ length: 3301 }, (_, mv) => leer(niveles, mv)));
    }
  });
});
