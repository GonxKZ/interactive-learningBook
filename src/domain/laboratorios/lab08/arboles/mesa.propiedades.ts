import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Operacion } from './modelo.ts';
import { mesaDeArboles } from './mesa.ts';
import type { AccionDelArbol } from './tipos.ts';

const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('poner' as const, 'buscar' as const, 'quitar' as const, 'recorrer' as const),
  clave: fc.oneof(fc.integer({ min: 0, max: 99 }), fc.constantFrom(-1, 0.5, 2 ** 31, 445, 1000)),
});

const accion: fc.Arbitrary<AccionDelArbol> = fc.oneof(
  fc.record({ tipo: fc.constant('pedir' as const), operacion }),
  fc.record({ tipo: fc.constantFrom('paso' as const, 'terminar' as const, 'enfriar' as const) }),
);

probarAccionesDelLector(mesaDeArboles, accion);
