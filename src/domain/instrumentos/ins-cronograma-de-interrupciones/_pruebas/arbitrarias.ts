import { fc } from '@fast-check/vitest';
import type { Configuracion, Fuente } from '../cronograma.ts';

const fuente: fc.Arbitrary<Fuente> = fc.record({
  nombre: fc.constantFrom('botón', 'puerto serie', 'reloj'),
  prioridad: fc.integer({ min: 0, max: 4 }),
  primera: fc.integer({ min: 1, max: 30 }),
  cada: fc.option(fc.integer({ min: 1, max: 40 })),
  dura: fc.integer({ min: 1, max: 12 }),
});

export const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  fuentes: fc.array(fuente, { minLength: 1, maxLength: 4 }),
  seccion: fc.option(
    fc.record({ desde: fc.integer({ min: 1, max: 20 }), dura: fc.integer({ min: 1, max: 40 }) }),
  ),
  ahorra: fc.boolean(),
});
