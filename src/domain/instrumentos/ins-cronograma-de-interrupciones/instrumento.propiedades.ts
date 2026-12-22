import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './cronograma.ts';
import { mesaDelCronograma } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'seguir' }),
  fc.record({ tipo: fc.constant('pedir' as const), fuente: fc.integer({ min: -1, max: 4 }) }),
);

probarAccionesDelLector(mesaDelCronograma, accion);
