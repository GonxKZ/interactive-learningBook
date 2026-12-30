import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePratt } from './instrumento.ts';

probarAccionesDelLector(mesaDePratt, fc.constantFrom('paso', 'salir'));
