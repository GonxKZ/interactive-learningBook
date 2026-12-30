import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { PERDIDAS } from './carrera.ts';
import { mesaDeLosFlujos } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  { weight: 2, arbitrary: fc.constant({ tipo: 'pierde' as const }) },
  fc.record({ tipo: fc.constant('perdida' as const), perdida: fc.constantFrom(...PERDIDAS) }),
  fc.constant({ tipo: 'otra' as const }),
);

probarAccionesDelLector(mesaDeLosFlujos, accion);
