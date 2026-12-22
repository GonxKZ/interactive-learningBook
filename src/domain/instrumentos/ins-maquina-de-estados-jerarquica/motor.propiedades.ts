import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeMaquinas } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeMaquinas,
  fc.oneof(
    fc.record({ tipo: fc.constant('seguir' as const) }),
    fc.record({
      tipo: fc.constant('mandar' as const),
      evento: fc.constantFrom('tiempo', 'avería', 'reparado', 'anochece', 'amanece', 'terremoto'),
    }),
  ),
);
