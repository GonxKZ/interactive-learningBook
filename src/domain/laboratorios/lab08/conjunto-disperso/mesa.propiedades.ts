import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Operacion } from './modelo.ts';
import { mesaDelConjunto } from './mesa.ts';
import type { AccionDelConjunto } from './tipos.ts';

const valor = fc.oneof(fc.integer({ min: -1, max: 16 }), fc.constantFrom(900, 8191, 8192, 0.5));
const handle = fc.record({
  ranura: fc.integer({ min: -1, max: 16 }),
  generacion: fc.integer({ min: -1, max: 4 }),
});

const operacion: fc.Arbitrary<Operacion> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('meter' as const, 'quitar' as const, 'contiene' as const), valor }),
  fc.record({ tipo: fc.constantFrom('vaciar' as const, 'recorrer' as const) }),
  fc.record({ tipo: fc.constant('quitar-pares' as const), sentido: fc.constant('atras' as const) }),
  fc.record({ tipo: fc.constant('crear' as const), ranura: fc.integer({ min: -1, max: 16 }) }),
  fc.record({ tipo: fc.constantFrom('destruir' as const, 'usar' as const), handle }),
);

const accion: fc.Arbitrary<AccionDelConjunto> = fc.oneof(
  fc.record({ tipo: fc.constant('pedir' as const), operacion }),
  fc.record({ tipo: fc.constantFrom('paso' as const, 'terminar' as const, 'enfriar' as const) }),
);

probarAccionesDelLector(mesaDelConjunto, accion);
