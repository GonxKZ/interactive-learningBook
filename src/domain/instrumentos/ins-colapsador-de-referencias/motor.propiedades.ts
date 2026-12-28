import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDelColapsador } from './instrumento.ts';

probarAccionesDelLector(mesaDelColapsador, fc.constant<Accion>({ tipo: 'seguir' }));
