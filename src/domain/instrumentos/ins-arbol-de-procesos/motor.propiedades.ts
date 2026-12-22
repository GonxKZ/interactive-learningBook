import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelArbol } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelArbol,
  fc.record({
    tipo: fc.constantFrom('avanza', 'mata'),
    pid: fc.integer({ min: 99, max: 105 }),
  }),
);
