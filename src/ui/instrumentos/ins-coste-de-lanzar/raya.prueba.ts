import { describe, expect, test } from 'vitest';
import { alcance, camino, redondo, tramosDe } from './raya.ts';

const BUENA = { bien: 100, mal: 0 };
const CON_FALLO = { bien: 99, mal: 1 };

describe('la raya', () => {
  test('sube con las buenas y cae con los fallos', () => {
    expect(tramosDe({ niveles: 4, tandas: [BUENA, CON_FALLO, BUENA] })).toEqual([
      { sube: 2000, cae: 2000 },
      { sube: 3980, cae: 3980 - 22_060 },
      { sube: -16_080, cae: -16_080 },
    ]);
  });

  test('empieza en el cero, que está en medio, y donde hay un fallo baja en vertical', () => {
    const tramos = [
      { sube: 50, cae: 50 },
      { sube: 100, cae: -100 },
    ];
    expect(camino(tramos, 4, 100)).toBe('M0 50L25.00 25.00L50.00 0.00V100.00');
    expect(camino([], 4, 100)).toBe('M0 50');
  });
});

describe('el eje', () => {
  test.each([
    [0, 1],
    [7, 8],
    [100, 100],
    [22_060, 25_000],
    [69_104, 80_000],
    [99_000, 100_000],
  ])('de %d sube hasta %d', (valor, hasta) => {
    expect(redondo(valor)).toBe(hasta);
  });

  test('es el mismo en todos los pasos de una historia, y crece si el lector añade fallos', () => {
    const inicial = { niveles: 4, fallaCada: 1000, tandas: [] };
    const alEmpezar = alcance(inicial, 44);
    expect(alEmpezar).toBe(20_000);
    expect(alcance({ ...inicial, tandas: Array.from({ length: 9 }, () => BUENA) }, 44)).toBe(alEmpezar);
    const tandas = Array.from({ length: 6 }, () => ({ bien: 0, mal: 1 }));
    expect(alcance({ ...inicial, tandas }, 44)).toBeGreaterThan(100_000);
  });
});
