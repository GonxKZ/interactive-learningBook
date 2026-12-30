import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeSintesis } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeSintesis,
  fc.record({
    tipo: fc.constantFrom('ejemplo' as const, 'quita' as const),
    x: fc.oneof(fc.integer({ min: -5, max: 5 }), fc.integer({ min: -1200, max: 1200 }), fc.constant(0.5)),
  }),
);
