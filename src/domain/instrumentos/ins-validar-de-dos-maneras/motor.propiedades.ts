import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeValidar } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { CAMPOS } from './validar.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constant('escribe' as const), campo: fc.constantFrom(...CAMPOS) }),
);

probarAccionesDelLector(mesaDeValidar, accion);
