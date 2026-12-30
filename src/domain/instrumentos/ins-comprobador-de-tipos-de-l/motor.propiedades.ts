import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelComprobador } from './instrumento.ts';

probarAccionesDelLector(mesaDelComprobador, fc.constantFrom('paso', 'salir'));
