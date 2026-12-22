import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeProtocolos } from './instrumento.ts';
import type { Acceso } from './protocolo.ts';

/** También los que no proceden: un núcleo o una variable que no hay. */
const acceso: fc.Arbitrary<Acceso> = fc.record({
  nucleo: fc.integer({ min: -1, max: 4 }),
  clase: fc.constantFrom('lee', 'escribe'),
  variable: fc.integer({ min: -1, max: 4 }),
});

probarAccionesDelLector(mesaDeProtocolos, acceso);
