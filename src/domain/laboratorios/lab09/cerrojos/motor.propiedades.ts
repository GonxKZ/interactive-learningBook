import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeCerrojos } from './mesa.ts';
import type { Accion } from './tipos.ts';

const hilo = fc.integer({ min: 0, max: 6 });

probarAccionesDelLector(
  mesaDeCerrojos,
  fc.oneof(
    { weight: 6, arbitrary: hilo.map((quien): Accion => ({ tipo: 'avanzar', hilo: quien })) },
    { weight: 3, arbitrary: hilo.map((quien): Accion => ({ tipo: 'vaciar', hilo: quien })) },
    {
      weight: 1,
      arbitrary: fc
        .constantFrom('dos-dentro' as const, 'atasco' as const, null)
        .map((meta): Accion => ({ tipo: 'buscar', meta })),
    },
  ),
);
