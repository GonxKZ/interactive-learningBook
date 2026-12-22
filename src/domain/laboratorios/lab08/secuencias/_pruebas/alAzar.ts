/** Formas y operaciones al azar para las propiedades de la mesa. */
import { fc } from '@fast-check/vitest';
import { CRECIMIENTOS, normalizar } from '../modelo.ts';
import type { Forma, Operacion } from '../modelo.ts';

export const formas: fc.Arbitrary<Forma> = fc
  .record({
    estrategia: fc.constantFrom('vector' as const, 'lista' as const),
    crecimiento: fc.constantFrom(...CRECIMIENTOS),
    reserva: fc.oneof(fc.constant(0), fc.integer({ min: 1, max: 40 })),
    barajada: fc.boolean(),
    principio: fc.constantFrom(0, 16, 32, 48),
    inicial: fc.oneof(
      fc.array(fc.integer({ min: -9, max: 9 }), { maxLength: 12 }),
      fc.array(fc.integer({ min: -9, max: 9 }), { minLength: 33, maxLength: 45 }),
    ),
  })
  .map(normalizar);

const valor = fc.integer({ min: -3, max: 3 });
const posicion = fc.oneof(fc.integer({ min: 0, max: 9 }), fc.integer({ min: 0, max: 45 }));

export const operaciones: fc.Arbitrary<readonly Operacion[]> = fc.array(
  fc.oneof(
    fc.record({
      tipo: fc.constant('anadir' as const),
      valor,
      cuantos: fc.oneof(fc.constant(1), fc.integer({ min: 2, max: 40 })),
    }),
    fc.record({ tipo: fc.constant('meter' as const), valor, posicion }),
    fc.record({ tipo: fc.constant('meter-aqui' as const), valor }),
    fc.record({ tipo: fc.constantFrom('quitar' as const, 'apuntar' as const), posicion }),
    fc.record({ tipo: fc.constantFrom('recorrer' as const, 'seguir' as const) }),
  ),
  { minLength: 1, maxLength: 25 },
);
