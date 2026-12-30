import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDelAtlas } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelAtlas,
  fc.nat({ max: 8 }).map((cual): Accion => ({ tipo: 'contestar', cual })),
);
