import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeReintentos } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  {
    weight: 2,
    arbitrary: fc.record({ tipo: fc.constant('intentos' as const), piso: fc.integer({ min: 0, max: 5 }) }),
  },
  fc.constant({ tipo: 'avisa' as const }),
);

probarAccionesDelLector(mesaDeReintentos, accion);
