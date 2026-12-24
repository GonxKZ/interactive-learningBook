import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelVoraz } from './instrumento.ts';

probarAccionesDelLector(mesaDelVoraz, fc.record({ tarea: fc.integer({ min: 0, max: 19 }) }));
