import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDeNotas } from './instrumento.ts';

probarAccionesDelLector(mesaDeNotas, fc.constant<Accion>({ tipo: 'seguir' }));
