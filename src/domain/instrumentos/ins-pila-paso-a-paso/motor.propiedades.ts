import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPila } from './instrumento.ts';

probarAccionesDelLector(mesaDeLaPila, fc.constant({ tipo: 'ejecutar' } as const));
