import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Operacion } from './modelo.ts';
import { mesaDeTablas } from './mesa.ts';
import type { AccionDeTabla } from './tipos.ts';

const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('poner' as const, 'buscar' as const, 'quitar' as const),
  clave: fc.oneof(fc.integer({ min: 0, max: 99 }), fc.constantFrom(-1, 0.5, 2 ** 31, 891, 45)),
});

const accion: fc.Arbitrary<AccionDeTabla> = fc.oneof(
  fc.record({ tipo: fc.constant('pedir' as const), operacion }),
  fc.record({ tipo: fc.constantFrom('paso' as const, 'terminar' as const, 'enfriar' as const) }),
);

probarAccionesDelLector(mesaDeTablas, accion);
