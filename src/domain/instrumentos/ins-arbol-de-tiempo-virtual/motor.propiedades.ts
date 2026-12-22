import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelTiempoVirtual } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelTiempoVirtual,
  fc.oneof(
    fc.constant({ tipo: 'sigue' } as const),
    fc.record({
      tipo: fc.constant('nice' as const),
      quien: fc.constantFrom('A', 'B', 'M', 'Z'),
      valor: fc.integer({ min: -25, max: 25 }),
    }),
  ),
);
