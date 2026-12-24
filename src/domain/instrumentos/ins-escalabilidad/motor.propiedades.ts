import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { ajuste, ley } from './estado.ts';
import { mesaDeLaEscalabilidad } from './instrumento.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(
  mesaDeLaEscalabilidad,
  fc.oneof(
    { weight: 4, arbitrary: fc.constant<Accion>({ tipo: 'otro-hilo' }) },
    {
      weight: 3,
      arbitrary: fc.record({
        tipo: fc.constant('mover' as const),
        cual: fc.constantFrom('sigma' as const, 'kappa' as const),
        en: fc.constantFrom(-50, -5, 5, 50),
      }),
    },
    { weight: 1, arbitrary: fc.constant<Accion>({ tipo: 'ajustar' }) },
  ),
);

describe('con cualquier par de coeficientes', () => {
  test.prop(
    [fc.integer({ min: 0, max: 400 }), fc.integer({ min: 0, max: 150 }), fc.integer({ min: 4, max: 12 })],
    { numRuns: 50 },
  )('el ajuste de una curva exacta los encuentra', (sigma, kappa, cuantos) => {
    const puntos = Array.from({ length: cuantos }, (_, i) => ley({ sigma, kappa }, i + 1));
    expect(ajuste(puntos)).toEqual({ sigma, kappa });
  });
});
