import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaLlamada } from './instrumento.ts';

probarAccionesDelLector(mesaDeLaLlamada, fc.constant({ tipo: 'paso' }));
