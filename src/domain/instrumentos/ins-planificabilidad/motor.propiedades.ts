import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePlanificabilidad } from './instrumento.ts';

probarAccionesDelLector(
  mesaDePlanificabilidad,
  fc.oneof(
    fc.record({ tipo: fc.constant('seguir' as const) }),
    fc.record({ tipo: fc.constant('alargar' as const), tarea: fc.integer({ min: -1, max: 4 }) }),
  ),
);
