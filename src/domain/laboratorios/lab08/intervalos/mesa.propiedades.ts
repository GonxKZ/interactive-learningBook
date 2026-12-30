import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeIntervalos } from './mesa.ts';
import type { Operacion } from './modelo.ts';
import type { AccionDeIntervalos } from './tipos.ts';

const elemento = fc.oneof(
  { weight: 9, arbitrary: fc.integer({ min: 1, max: 16 }) },
  { weight: 1, arbitrary: fc.constantFrom(0, -1, 2.5, 64, 1024, 2000) },
);
const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('preguntar' as const, 'anadir' as const),
  desde: elemento,
  hasta: elemento,
  cuanto: fc.oneof(fc.integer({ min: -9, max: 9 }), fc.constantFrom(1000, 1001, 0.5)),
});

const accion: fc.Arbitrary<AccionDeIntervalos> = fc.oneof(
  fc.record({ tipo: fc.constant('pedir' as const), operacion }),
  fc.record({ tipo: fc.constantFrom('paso' as const, 'terminar' as const, 'enfriar' as const) }),
);

probarAccionesDelLector(mesaDeIntervalos, accion);
