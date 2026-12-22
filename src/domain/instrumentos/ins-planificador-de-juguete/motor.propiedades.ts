import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelPlanificador } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelPlanificador,
  fc.oneof(
    fc.record({ tipo: fc.constant('seguir' as const) }),
    fc.record({
      tipo: fc.constantFrom('avisar' as const, 'suspender' as const, 'reanudar' as const),
      tarea: fc.integer({ min: -1, max: 4 }),
    }),
  ),
);
