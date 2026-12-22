import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Patron } from '../comun/patrones.ts';
import { mesaDeBancos } from './mesa.ts';
import type { AccionDeBancos } from './motor.ts';

const entero = fc.integer({ min: -2, max: 70 });

const patron: fc.Arbitrary<Patron> = fc.oneof(
  fc.record({ tipo: fc.constant('paso'), paso: entero, inicio: entero }),
  fc.record({ tipo: fc.constant('columna'), columna: entero, relleno: fc.integer({ min: -1, max: 6 }) }),
  fc.record({ tipo: fc.constant('columna-barajada'), columna: entero }),
  fc.record({
    tipo: fc.constant('bits-al-reves'),
    bits: fc.integer({ min: 3, max: 12 }),
    relleno: fc.integer({ min: -1, max: 2 }),
  }),
);

const accion: fc.Arbitrary<AccionDeBancos> = fc.oneof(
  fc.constant({ tipo: 'servir' }),
  fc.constant({ tipo: 'servir-todas' }),
  fc.constant({ tipo: 'sortear' }),
  fc.record({ tipo: fc.constant('elegir'), patron }),
  fc.record({ tipo: fc.constant('rellenar'), relleno: fc.integer({ min: -1, max: 6 }) }),
  fc.record({
    tipo: fc.constant('pintar'),
    carril: fc.oneof(fc.integer({ min: -1, max: 33 }), fc.constant(1.5)),
    palabra: fc.oneof(fc.integer({ min: -1, max: 2050 }), fc.constant(0.5)),
  }),
);

probarAccionesDelLector(mesaDeBancos, accion);
