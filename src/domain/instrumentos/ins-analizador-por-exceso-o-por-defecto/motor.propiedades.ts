import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { BATERIA } from './bateria.ts';
import { mesaDelAnalizador } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelAnalizador,
  fc.record({
    tipo: fc.constant('mirar'),
    funcion: fc.constantFrom(...BATERIA.map(({ id }) => id), 'ninguna'),
  }),
);
