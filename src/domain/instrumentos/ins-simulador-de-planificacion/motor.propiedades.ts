import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePlanificacion } from './instrumento.ts';

probarAccionesDelLector(mesaDePlanificacion, fc.record({ elige: fc.constantFrom('A', 'B', 'C', 'Z', null) }));
