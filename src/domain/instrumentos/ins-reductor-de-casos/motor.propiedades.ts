import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelReductor } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelReductor,
  fc.record({
    tipo: fc.constant('quita' as const),
    lineas: fc.uniqueArray(fc.integer({ min: 0, max: 18 }), { maxLength: 6 }),
  }),
);
