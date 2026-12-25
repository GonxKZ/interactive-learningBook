import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPruebaDeTornasol } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { HILOS, TODAS, VALLAS } from './reglas.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      tipo: fc.constant('llega' as const),
      cual: fc
        .tuple(fc.constantFrom(...HILOS), fc.constantFrom('primera' as const, 'segunda' as const))
        .map(([hilo, lugar]) => `${hilo}/${lugar}` as const),
    }),
  },
  fc.record({ tipo: fc.constant('valla' as const), valla: fc.constantFrom(...VALLAS) }),
  fc.record({ tipo: fc.constant('prueba' as const), prueba: fc.constantFrom(...TODAS) }),
  fc.constant({ tipo: 'repite' as const }),
);

probarAccionesDelLector(mesaDeLaPruebaDeTornasol, accion);
