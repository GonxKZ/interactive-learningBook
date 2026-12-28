import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDeMiembros } from './instrumento.ts';

probarAccionesDelLector(mesaDeMiembros, fc.constant<Accion>({ tipo: 'mirar' }));
