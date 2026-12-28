import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { CANALES, SUCURSALES } from './banco.ts';
import { mesaDeLosMarcadores } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({
    tipo: fc.constantFrom('manda' as const, 'anota' as const),
    quien: fc.constantFrom(...SUCURSALES),
  }),
  {
    weight: 3,
    arbitrary: fc
      .record({ canal: fc.constantFrom(...CANALES), lugar: fc.integer({ min: 0, max: 2 }) })
      .map(({ canal, lugar }) => ({ tipo: 'llega' as const, ...canal, lugar })),
  },
);

probarAccionesDelLector(mesaDeLosMarcadores, accion);
