import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTornasol } from './instrumento.ts';

/** Accesos que existen, que no existen y que están mal escritos. */
const pon = fc.oneof(
  fc.tuple(fc.nat(4), fc.nat(3)).map(([hilo, lugar]) => `${hilo}.${lugar}`),
  fc.constantFrom('', '0', '0.', '0.00', '1.0.0', 'x'),
);

probarAccionesDelLector(mesaDeTornasol, fc.record({ pon }));
