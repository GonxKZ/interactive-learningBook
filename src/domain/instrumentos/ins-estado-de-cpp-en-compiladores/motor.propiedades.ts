import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { COMPILADORES } from './estado.ts';
import type { Accion } from './estado.ts';
import { mesaDeCompiladores } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeCompiladores,
  fc.constantFrom(...COMPILADORES).map((cual): Accion => ({ tipo: 'subir', cual })),
);
