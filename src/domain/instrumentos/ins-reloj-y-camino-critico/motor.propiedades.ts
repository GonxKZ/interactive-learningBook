import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelReloj } from './instrumento.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(mesaDelReloj, fc.constantFrom<Accion>({ tipo: 'paso' }, { tipo: 'hasta-el-flanco' }));
