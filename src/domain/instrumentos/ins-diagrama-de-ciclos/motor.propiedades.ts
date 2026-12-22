import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelDiagrama } from './instrumento.ts';
import { REGISTROS } from './programa.ts';

const linea = fc.integer({ min: 0, max: 10 }).map((numero) => `i${String(numero)}`);

probarAccionesDelLector(
  mesaDelDiagrama,
  fc.oneof(
    fc.record({ tipo: fc.constant('avanzar') }),
    fc.record({ tipo: fc.constant('mover'), linea, a: fc.integer({ min: -2, max: 9 }) }),
    fc.record({
      tipo: fc.constant('cambiar-registro'),
      linea,
      hueco: fc.constantFrom('rd', 'rs1', 'rs2'),
      registro: fc.oneof(fc.constantFrom(...REGISTROS), fc.constant('x99')),
    }),
    fc.record({ tipo: fc.constant('volver-al-original') }),
  ),
);
