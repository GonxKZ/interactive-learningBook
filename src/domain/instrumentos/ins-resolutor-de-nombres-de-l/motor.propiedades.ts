import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelResolutor } from './instrumento.ts';

probarAccionesDelLector(mesaDelResolutor, fc.constantFrom('paso', 'salir'));
