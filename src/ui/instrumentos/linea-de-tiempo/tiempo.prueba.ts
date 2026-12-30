import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { DEDO, escalaEntera, escalaPara, numerosDelEje, parteDe, VUELO, zonasDe } from './tiempo.ts';
import type { Trecho } from './tiempo.ts';

/** Trozos seguidos que duran eso. */
const seguidos = (...duran: readonly number[]): readonly Trecho[] => {
  let hasta = 0;
  return duran.map((dura) => {
    const desde = hasta;
    hasta += dura;
    return { desde, hasta };
  });
};

describe('dónde responde cada trozo al dedo', () => {
  it('si todos son anchos, justo donde están', () => {
    expect(zonasDe(seguidos(10, 20, 10), 5)).toEqual(seguidos(10, 20, 10));
    expect(zonasDe([], 5)).toEqual([]);
  });

  it('uno estrecho coge lo que le falta de los dos de al lado', () => {
    expect(zonasDe(seguidos(10, 1, 10), 5)).toEqual([
      { desde: 0, hasta: 8 },
      { desde: 8, hasta: 13 },
      { desde: 13, hasta: 21 },
    ]);
  });

  it('detrás del último solo hay sitio para un dedo', () => {
    expect(zonasDe(seguidos(20, 20, 1, 1, 1), 5)).toEqual([
      { desde: 0, hasta: 20 },
      { desde: 20, hasta: 33 },
      { desde: 33, hasta: 38 },
      { desde: 38, hasta: 43 },
      { desde: 43, hasta: 48 },
    ]);
  });

  test.prop([
    fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 1, maxLength: 30 }),
    fc.integer({ min: 1, max: 12 }),
  ])('cada uno tiene al menos un dedo, van seguidos y empiezan en el principio', (duran, dedo) => {
    const zonas = zonasDe(seguidos(...duran), dedo);
    expect(zonas).toHaveLength(duran.length);
    expect(zonas[0]?.desde).toBe(0);
    for (const [lugar, { desde, hasta }] of zonas.entries()) {
      expect(hasta - desde).toBeGreaterThanOrEqual(dedo - 1e-9);
      if (lugar > 0) expect(desde).toBe(zonas[lugar - 1]?.hasta);
    }
  });
});

describe('a qué escala va el tiempo', () => {
  const historia = (...duran: readonly number[]) => {
    const trozos = seguidos(...duran);
    return { trozos, hasta: trozos.at(-1)?.hasta ?? 0 };
  };

  it('la justa para que se toque cada trozo, y la misma para las dos historias', () => {
    expect(escalaPara([historia(60, 30, 6)])).toEqual({ minima: 0.6, ventana: 100, salto: 20 });
    const estrecha = escalaPara([historia(60, 30, 6), historia(1, 1, 1, 1, 1, 1, 1, 1)]);
    expect(estrecha.minima).toBeGreaterThan(15);
    expect(estrecha.minima).toBeLessThanOrEqual(DEDO);
    expect(estrecha.ventana).toBe(100);
  });

  test.prop([fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 1, maxLength: 12 })])(
    'si cabe un dedo por trozo, el último tampoco se sale de su sitio',
    (duran) => {
      const una = historia(...duran);
      const { minima } = escalaPara([una]);
      fc.pre(minima < DEDO);
      const dedo = DEDO / minima;
      expect(zonasDe(una.trozos, dedo).at(-1)?.hasta).toBeLessThanOrEqual(una.hasta + dedo + 1e-6);
    },
  );

  it('aunque no haya nada escrito, o haya muchísimo', () => {
    expect(escalaPara([historia()])).toEqual({ minima: 0.5, ventana: 10, salto: 2 });
    expect(escalaPara([historia(5000)]).ventana).toBe(5000);
    expect(numerosDelEje(45, 20)).toEqual([0, 20, 40]);
  });
});

test('cada cosa pasa a su hora, y queda sitio para que se vea llegar', () => {
  expect(parteDe(10, 0, 40)).toBe(0.25);
  expect(parteDe(40, 0, 40)).toBeCloseTo(1 - VUELO);
  expect(parteDe(-5, 0, 40)).toBe(0);
  expect(parteDe(3, 7, 7)).toBe(0);
});

describe('la escala de una línea que cabe entera', () => {
  it('cada número tiene su sitio también en la página más estrecha', () => {
    for (const hasta of [3, 10, 47, 190, 940, 3200]) {
      const { ventana, salto } = escalaEntera(hasta);
      expect(ventana).toBeGreaterThanOrEqual(hasta);
      // Con 150 píxeles para toda la ventana, lo que le toca a cada salto.
      expect((150 * salto) / ventana).toBeGreaterThanOrEqual(28);
      expect(numerosDelEje(ventana, salto).length).toBeGreaterThan(1);
    }
    expect(escalaEntera(940)).toEqual({ minima: 0, ventana: 1000, salto: 200 });
  });
});
