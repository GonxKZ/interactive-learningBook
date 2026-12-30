import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTextoYTiempo } from './instrumento.ts';
import { BLOQUES } from './programas.ts';

probarAccionesDelLector(
  mesaDeTextoYTiempo,
  fc.oneof(
    fc.constantFrom({ tipo: 'paso' } as const, { tipo: 'acaba' } as const),
    fc.record({
      tipo: fc.constantFrom('pide' as const, 'devuelve' as const),
      bloque: fc.constantFrom(...BLOQUES),
    }),
  ),
);
