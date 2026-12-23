import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelAcarreo } from './instrumento.ts';
import type { Accion } from './motor.ts';

const numero = fc.oneof(
  fc.array(fc.constantFrom('0', '1'), { minLength: 16, maxLength: 16 }).map((cifras) => cifras.join('')),
  fc.constantFrom('', '01', 'xxxxxxxxxxxxxxxx'),
);

probarAccionesDelLector(
  mesaDelAcarreo,
  fc.oneof<fc.Arbitrary<Accion>[]>(
    fc.record({ tipo: fc.constantFrom('puerta', 'espera') }),
    fc.record({
      tipo: fc.constant('cambia'),
      numero: fc.constantFrom('a', 'b'),
      cifra: fc.integer({ min: -1, max: 33 }),
    }),
    fc.record({ tipo: fc.constant('suma'), a: numero, b: numero }),
  ),
);
