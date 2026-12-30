import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { MAQUINAS } from './almacen.ts';
import { mesaDelQuorum } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 2, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constantFrom('escribe' as const, 'lee' as const, 'devuelve' as const) }),
  fc.record({ tipo: fc.constant('cambia' as const), cual: fc.constantFrom(...MAQUINAS) }),
);

probarAccionesDelLector(mesaDelQuorum, accion);
