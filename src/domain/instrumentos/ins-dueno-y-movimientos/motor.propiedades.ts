import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosDuenos } from './instrumento.ts';
import type { Accion } from './motor.ts';
import { QUE_CAMBIOS } from './programa.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.constant({ tipo: 'desde-el-principio' as const }),
  {
    weight: 4,
    arbitrary: fc.record({
      tipo: fc.constant('cambia' as const),
      cambio: fc.record({ que: fc.constantFrom(...QUE_CAMBIOS), linea: fc.integer({ min: 0, max: 12 }) }),
    }),
  },
);

probarAccionesDelLector(mesaDeLosDuenos, accion);
