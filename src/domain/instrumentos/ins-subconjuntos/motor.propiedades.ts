import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeSubconjuntos } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 8, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
  fc.record({ tipo: fc.constantFrom('apaga' as const, 'enciende' as const) }),
);

probarAccionesDelLector(mesaDeSubconjuntos, accion);
