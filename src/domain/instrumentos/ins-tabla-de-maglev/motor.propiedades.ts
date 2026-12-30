import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeMaglev } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 8, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({
    tipo: fc.constant('toca' as const),
    quien: fc.constantFrom('s0', 's1', 's2', 's3', 's4', 'b0', 'b1', 'b2'),
  }),
);

probarAccionesDelLector(mesaDeMaglev, accion);
