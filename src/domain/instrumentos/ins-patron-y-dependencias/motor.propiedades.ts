import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePatrones } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { HILOS_COMO_MUCHO } from './patrones.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constant('hilos' as const), hilos: fc.integer({ min: 1, max: HILOS_COMO_MUCHO }) }),
);

probarAccionesDelLector(mesaDePatrones, accion);
