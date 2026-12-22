import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeAvisos } from './instrumento.ts';

probarAccionesDelLector(mesaDeAvisos, fc.record({ tipo: fc.constant('paso') }));
