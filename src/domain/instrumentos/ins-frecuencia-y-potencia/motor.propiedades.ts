import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeFrecuenciaYPotencia } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeFrecuenciaYPotencia,
  fc.oneof(
    fc.record({
      tipo: fc.constant('cambiar-frecuencia'),
      a: fc.oneof(
        fc.integer({ min: -1, max: 30 }).map((pasos) => pasos * 200),
        fc.integer({ max: 7000 }),
      ),
    }),
    fc.record({ tipo: fc.constant('cambiar-nucleos'), a: fc.integer({ min: -1, max: 20 }) }),
  ),
);
