import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import { mesaDelProgramaEnNumeros } from './instrumento.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'orden' }),
  fc.record({
    tipo: fc.constant('escribe' as const),
    celda: fc.integer({ min: -1, max: 17 }),
    valor: fc.integer({ min: -3, max: 260 }),
  }),
);

probarAccionesDelLector(mesaDelProgramaEnNumeros, acciones);
