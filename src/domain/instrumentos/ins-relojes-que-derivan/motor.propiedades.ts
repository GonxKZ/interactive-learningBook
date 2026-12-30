import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosRelojes } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { CADA, QUIENES } from './relojes.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({
    tipo: fc.constant('tuerce' as const),
    quien: fc.constantFrom(...QUIENES),
    hacia: fc.constantFrom(1 as const, -1 as const),
  }),
  fc.record({ tipo: fc.constant('cada' as const), cada: fc.constantFrom(...CADA) }),
);

probarAccionesDelLector(mesaDeLosRelojes, accion);
