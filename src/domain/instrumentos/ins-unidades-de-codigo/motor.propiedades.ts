import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLasUnidades } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeLasUnidades,
  fc.oneof(
    fc.constant({ tipo: 'letra' as const }),
    fc.record({ tipo: fc.constant('cortar' as const), hasta: fc.integer({ min: 1, max: 64 }) }),
  ),
);
