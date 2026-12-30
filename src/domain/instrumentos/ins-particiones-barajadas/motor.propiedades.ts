import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeParticiones } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({
    tipo: fc.constant('manera' as const),
    manera: fc.constantFrom('barajadas' as const, 'fijas' as const),
  }),
  fc.constant({ tipo: 'otro' as const }),
);

probarAccionesDelLector(mesaDeParticiones, accion);
