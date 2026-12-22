import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeSecuencias } from './mesa.ts';
import type { Operacion } from './modelo.ts';
import type { AccionDeSecuencias } from './tipos.ts';

const posicion = fc.oneof(
  { weight: 9, arbitrary: fc.integer({ min: 0, max: 9 }) },
  { weight: 1, arbitrary: fc.constantFrom(-1, 2.5, 40, 500, 3000) },
);
const valor = fc.oneof(
  { weight: 9, arbitrary: fc.integer({ min: -3, max: 9 }) },
  { weight: 1, arbitrary: fc.constantFrom(1_000_001, 0.5) },
);
const operacion: fc.Arbitrary<Operacion> = fc.oneof(
  fc.record({
    tipo: fc.constant('anadir' as const),
    valor,
    cuantos: fc.oneof(fc.constant(1), fc.integer({ min: 0, max: 20 }), fc.constantFrom(100, 5000)),
  }),
  fc.record({ tipo: fc.constant('meter' as const), valor, posicion }),
  fc.record({ tipo: fc.constant('meter-aqui' as const), valor }),
  fc.record({ tipo: fc.constantFrom('quitar' as const, 'apuntar' as const), posicion }),
  fc.record({ tipo: fc.constantFrom('recorrer' as const, 'seguir' as const) }),
);

const accion: fc.Arbitrary<AccionDeSecuencias> = fc.oneof(
  fc.record({ tipo: fc.constant('pedir' as const), operacion }),
  fc.record({ tipo: fc.constantFrom('paso' as const, 'terminar' as const, 'enfriar' as const) }),
);

probarAccionesDelLector(mesaDeSecuencias, accion);
