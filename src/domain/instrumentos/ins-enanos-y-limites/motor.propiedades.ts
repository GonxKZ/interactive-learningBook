import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { CALCULOS } from './frenos.ts';
import { mesaDeEnanos } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({
    tipo: fc.constant('calculo' as const),
    calculo: fc.constantFrom(...CALCULOS, 'tuyo' as const),
  }),
  fc.constant({ tipo: 'memoria' as const }),
);

probarAccionesDelLector(mesaDeEnanos, accion);
