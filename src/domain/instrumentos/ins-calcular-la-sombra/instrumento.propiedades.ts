import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { PASOS, mesaDeLaSombra } from './instrumento.ts';

probarAccionesDelLector(mesaDeLaSombra, fc.record({ paso: fc.constantFrom(...PASOS) }));
