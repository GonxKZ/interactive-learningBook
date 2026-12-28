import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDelTemporal } from './instrumento.ts';

probarAccionesDelLector(mesaDelTemporal, fc.constant<Accion>({ tipo: 'seguir' }));
