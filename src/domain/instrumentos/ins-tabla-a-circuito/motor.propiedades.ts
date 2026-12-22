import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTablas } from './instrumento.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(
  mesaDeTablas,
  fc.oneof<fc.Arbitrary<Accion>[]>(
    fc.constant({ tipo: 'sigue' }),
    fc.record({ tipo: fc.constant('marca'), fila: fc.integer({ min: -1, max: 16 }) }),
  ),
);
