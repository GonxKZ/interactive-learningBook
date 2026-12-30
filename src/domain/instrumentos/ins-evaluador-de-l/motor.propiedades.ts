import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { CUALES, MANERAS } from './cuentas.ts';
import { mesaDelEvaluador } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constant('manera' as const), manera: fc.constantFrom(...MANERAS) }),
  fc.record({ tipo: fc.constant('cuenta' as const), cual: fc.constantFrom(...CUALES) }),
  fc.constant({ tipo: 'cambia' as const }),
);

probarAccionesDelLector(mesaDelEvaluador, accion);
