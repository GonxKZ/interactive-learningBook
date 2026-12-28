import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { MANERAS } from './despacho.ts';
import { mesaDelDobleDespacho } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constant('manera' as const), manera: fc.constantFrom(...MANERAS) }),
  fc.record({
    tipo: fc.constant('amplia' as const),
    con: fc.constantFrom('clase' as const, 'operacion' as const),
  }),
);

probarAccionesDelLector(mesaDelDobleDespacho, accion);
