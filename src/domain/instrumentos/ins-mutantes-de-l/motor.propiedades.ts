import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeMutantes } from './instrumento.ts';

const numero = fc.oneof(
  fc.integer({ min: -5, max: 2100 }).map(String),
  fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n }).map(String),
  fc.constantFrom('', '1,5', '9223372036854775808'),
);

probarAccionesDelLector(
  mesaDeMutantes,
  fc.record({
    tipo: fc.constant('prueba' as const),
    argumentos: fc.array(numero, { minLength: 1, maxLength: 2 }),
  }),
);
