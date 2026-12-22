import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelContador } from './instrumento.ts';

probarAccionesDelLector(mesaDelContador, fc.record({ hilo: fc.integer({ min: 0, max: 4 }) }));
