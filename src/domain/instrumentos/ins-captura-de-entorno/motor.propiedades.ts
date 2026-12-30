import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaCaptura } from './instrumento.ts';

probarAccionesDelLector(mesaDeLaCaptura, fc.constant({ tipo: 'seguir' as const }));
