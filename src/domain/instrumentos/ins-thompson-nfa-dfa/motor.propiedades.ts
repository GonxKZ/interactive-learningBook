import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeThompson } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeThompson,
  fc.oneof(
    fc.record({
      tipo: fc.constant('letra' as const),
      letra: fc.oneof(fc.constantFrom('0', '1', '_', 'a', 'b'), fc.string({ maxLength: 2 })),
    }),
    fc.record({ tipo: fc.constant('otra-vez' as const) }),
  ),
);
