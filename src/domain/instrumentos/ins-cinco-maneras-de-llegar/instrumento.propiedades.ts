import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLasManeras } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'anadir' as const }),
  fc.constant({ tipo: 'ordenar' as const }),
  fc.constant({ tipo: 'pedir-otra' as const }),
  fc.record({ tipo: fc.constant('quitar' as const), posicion: fc.integer({ min: -1, max: 17 }) }),
);

probarAccionesDelLector(mesaDeLasManeras, acciones);
