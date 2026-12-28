import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePredictores } from './instrumento.ts';

probarAccionesDelLector(
  mesaDePredictores,
  fc.oneof(
    fc.constant({ tipo: 'correr' }),
    fc.record({ tipo: fc.constant('cambiar'), donde: fc.integer({ min: -1, max: 9 }) }),
  ),
);
