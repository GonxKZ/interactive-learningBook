import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaSinCerrojos } from './mesa.ts';
import type { Accion } from './tipos.ts';

probarAccionesDelLector(
  mesaSinCerrojos,
  fc.oneof(
    {
      weight: 6,
      arbitrary: fc.integer({ min: 0, max: 4 }).map((hilo): Accion => ({ tipo: 'avanzar', hilo })),
    },
    { weight: 1, arbitrary: fc.constant<Accion>({ tipo: 'recoger' }) },
  ),
);
