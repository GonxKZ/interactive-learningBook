import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { MARGENES } from './elecciones.ts';
import { mesaDeLosPlazos } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constant('margen' as const), margen: fc.constantFrom(...MARGENES) }),
  fc.constant({ tipo: 'otra' as const }),
);

probarAccionesDelLector(mesaDeLosPlazos, accion);
