import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelBucle } from './instrumento.ts';

probarAccionesDelLector(mesaDelBucle, fc.constant({ tipo: 'seguir' as const }));
