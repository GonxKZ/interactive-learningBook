import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaTabla } from './instrumento.ts';

probarAccionesDelLector(mesaDeLaTabla, fc.record({ tipo: fc.constant('seguir' as const) }));
