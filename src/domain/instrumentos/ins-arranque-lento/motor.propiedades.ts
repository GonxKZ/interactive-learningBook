import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelArranque } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { INICIALES } from './rafagas.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constant('inicial' as const), inicial: fc.constantFrom(...INICIALES) }),
);

probarAccionesDelLector(mesaDelArranque, accion);
