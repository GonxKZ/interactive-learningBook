import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelCambio } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelCambio,
  fc.oneof(
    fc.constantFrom<Accion>({ tipo: 'ejecuta' }, { tipo: 'tic' }, { tipo: 'sigue' }),
    fc.record({ tipo: fc.constant('elige' as const), pid: fc.integer({ min: 0, max: 5 }) }),
  ),
);
