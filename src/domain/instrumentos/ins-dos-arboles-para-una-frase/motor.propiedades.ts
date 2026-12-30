import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeDosArboles } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeDosArboles,
  fc.oneof(
    fc.record({ tipo: fc.constant('parte' as const), operador: fc.integer({ min: -1, max: 5 }) }),
    fc.record({ tipo: fc.constant('otro' as const) }),
  ),
);
