import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelBiestable } from './instrumento.ts';
import type { Accion } from './motor.ts';

const bit = fc.constantFrom(0 as const, 1 as const);

probarAccionesDelLector(
  mesaDelBiestable,
  fc.oneof(
    fc.constant<Accion>({ tipo: 'paso' }),
    fc.record({
      tipo: fc.constant('toque' as const),
      entrada: fc.constantFrom('s', 'r', 'd', 'permiso', 'reloj', 'q', 'nada'),
      valor: bit,
    }),
  ),
);
