import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelDescenso } from './instrumento.ts';

probarAccionesDelLector(mesaDelDescenso, fc.constantFrom('paso', 'salir'));
