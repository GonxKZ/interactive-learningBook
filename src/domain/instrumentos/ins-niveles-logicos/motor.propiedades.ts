import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeNiveles } from './instrumento.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(
  mesaDeNiveles,
  fc.oneof<fc.Arbitrary<Accion>[]>(
    fc.constant({ tipo: 'tramo' }),
    fc.record({
      tipo: fc.constant('ruido'),
      mv: fc.oneof(fc.integer({ min: -10, max: 1600 }), fc.constant(0.5)),
    }),
    fc.record({ tipo: fc.constant('puertas'), hay: fc.boolean() }),
  ),
);
