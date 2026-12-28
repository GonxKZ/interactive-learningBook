import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeRecuperar } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 8, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.constant({ tipo: 'corta' as const }),
);

probarAccionesDelLector(mesaDeRecuperar, accion);
