import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePropiedades } from './instrumento.ts';

const numero = fc.oneof(
  fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n }).map(String),
  fc.integer({ min: -3, max: 3 }).map(String),
  fc.constantFrom('', '1,5', '9223372036854775808'),
);

probarAccionesDelLector(
  mesaDePropiedades,
  fc.record({
    tipo: fc.constant('propone' as const),
    caso: fc.array(numero, { minLength: 1, maxLength: 2 }),
  }),
);
