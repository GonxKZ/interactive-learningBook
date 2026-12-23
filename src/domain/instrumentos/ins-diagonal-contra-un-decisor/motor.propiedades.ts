import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Decisor } from './decisores.ts';
import { contrariaDe } from './decisores.ts';
import { mesaDeLaDiagonal } from './instrumento.ts';
import { cambiarDecisor, motor, TOPE } from './motor.ts';

const decisores: fc.Arbitrary<Decisor> = fc.oneof(
  fc.constant<Decisor>({ tipo: 'siempre-si' }),
  fc.constant<Decisor>({ tipo: 'siempre-no' }),
  fc.integer({ min: 1, max: 500 }).map((pasos): Decisor => ({ tipo: 'limite', pasos })),
);

probarAccionesDelLector(mesaDeLaDiagonal, fc.constant({ tipo: 'seguir' }));

test.prop([decisores, decisores])(
  'al cambiar de decisor, su contraria cambia con él y sigue ganando',
  (antes, despues) => {
    const cambiada = cambiarDecisor({ decisor: antes, programa: contrariaDe(antes) }, despues);
    expect(cambiada.programa).toEqual(contrariaDe(despues));
    expect(motor.iniciar(cambiada).juicio.veredicto).toBe('falla');
  },
);

test.prop([fc.oneof(fc.integer(), fc.double({ noNaN: true }))])(
  'cualquier número que escriba el lector acaba siendo una espera que se puede hacer',
  (pasos) => {
    const { decisor } = motor.iniciar({
      decisor: { tipo: 'limite', pasos },
      programa: { tipo: 'da-vueltas' },
    });
    if (decisor.tipo !== 'limite') throw new Error('El decisor ha cambiado de clase');
    expect(Number.isInteger(decisor.pasos)).toBe(true);
    expect(decisor.pasos).toBeGreaterThanOrEqual(1);
    expect(decisor.pasos).toBeLessThanOrEqual(TOPE);
  },
);
