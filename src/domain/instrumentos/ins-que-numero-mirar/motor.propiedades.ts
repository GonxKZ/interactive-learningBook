import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeQueNumeroMirar } from './instrumento.ts';
import type { Accion } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('abrir' as const) }),
  fc.record({ tipo: fc.constant('cerrar' as const), proceso: fc.integer({ min: 0, max: 8 }) }),
  fc.record({
    tipo: fc.constant('escribir' as const),
    proceso: fc.integer({ min: 0, max: 8 }),
    trozo: fc.integer({ min: -1, max: 10 }),
  }),
  fc.record({ tipo: fc.constant('leer' as const), mib: fc.integer({ min: -10, max: 900 }) }),
  fc.record({
    tipo: fc.constant('maximo' as const),
    mib: fc.oneof(fc.constant(null), fc.integer({ min: 0, max: 600 })),
  }),
);

probarAccionesDelLector(mesaDeQueNumeroMirar, accion);
