import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { LINEAS } from './estado.ts';
import type { Accion } from './estado.ts';
import { mesaDeLaTabla } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeLaTabla,
  fc.constantFrom(...LINEAS).map((cual): Accion => ({ tipo: 'ejecutar', cual })),
);
