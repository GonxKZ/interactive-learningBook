import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDeSalidas } from './instrumento.ts';

probarAccionesDelLector(
  mesaDeSalidas,
  fc.constantFrom<Accion>(
    { tipo: 'llamar', va: 'bien' },
    { tipo: 'llamar', va: 'mal' },
    { tipo: 'devolver' },
    { tipo: 'salir' },
  ),
);
