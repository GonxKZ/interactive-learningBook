import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeEnvios } from './mesa.ts';
import type { AccionDeEnvios } from './motor.ts';

const acciones: fc.Arbitrary<AccionDeEnvios> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'avanzar' } as const) },
  fc.constant({ tipo: 'esperar' } as const),
  fc.record({
    tipo: fc.constant('mover' as const),
    trozo: fc.integer({ min: -1, max: 9 }),
    stream: fc.oneof(fc.integer({ min: -1, max: 9 }), fc.double({ noNaN: true })),
  }),
);

probarAccionesDelLector(mesaDeEnvios, acciones, { historias: 20 });
