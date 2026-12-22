import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosBytes } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({
    tipo: fc.constant('cambiar-bit' as const),
    objeto: fc.constantFrom('a' as const, 'b' as const),
    byte: fc.integer({ min: -1, max: 9 }),
    bit: fc.integer({ min: -1, max: 9 }),
  }),
  fc.record({
    tipo: fc.constant('leer-como' as const),
    como: fc.constantFrom('bool', 'unsigned-char', 'int', 'float', 'double', 'particula'),
  }),
);

probarAccionesDelLector(mesaDeLosBytes, acciones);
