import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { esVersion, tramoDelHilo, VERSIONES } from './versiones.ts';

describe('las versiones', () => {
  it('van de P0 a P10, con la de punteros después de P1', () => {
    expect(Object.keys(VERSIONES)).toEqual([
      'P0',
      'P1',
      'P1p',
      'P2',
      'P3',
      'P4',
      'P5',
      'P6',
      'P7',
      'P8',
      'P9',
      'P10',
    ]);
  });

  it('distingue una versión de cualquier otro texto', () => {
    expect(esVersion('P1p')).toBe(true);
    expect(esVersion('P11')).toBe(false);
    expect(esVersion('toString')).toBe(false);
  });

  it('cada nombre empieza por la etiqueta de su lengüeta', () => {
    for (const [id, { nombre }] of Object.entries(VERSIONES)) {
      expect(nombre.split(' · ')[0]).toBe(id.replace('p', '′'));
    }
  });
});

describe('el reparto entre hilos', () => {
  it('con dieciséis celdas y tres hilos, tocan 5, 5 y 6', () => {
    expect([0, 1, 2].map((h) => tramoDelHilo(16, h, 3))).toEqual([
      [0, 5],
      [5, 10],
      [10, 16],
    ]);
  });

  test.prop([fc.integer({ min: 0, max: 10_000 }), fc.integer({ min: 1, max: 64 })])(
    'cada cosa le toca a un solo hilo, y a ninguno le tocan dos más que a otro',
    (total, hilos) => {
      const tramos = Array.from({ length: hilos }, (_, h) => tramoDelHilo(total, h, hilos));
      const largos = tramos.map(([desde, hasta]) => hasta - desde);
      expect(tramos[0]?.[0]).toBe(0);
      expect(tramos.at(-1)?.[1]).toBe(total);
      for (const [h, [desde]] of tramos.entries()) if (h > 0) expect(desde).toBe(tramos[h - 1]?.[1]);
      expect(Math.max(...largos) - Math.min(...largos)).toBeLessThanOrEqual(1);
    },
  );
});
