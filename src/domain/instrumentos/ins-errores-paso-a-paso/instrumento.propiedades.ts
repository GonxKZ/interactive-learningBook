import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeErrores } from './instrumento.ts';

probarAccionesDelLector(mesaDeErrores, fc.record({ linea: fc.integer({ min: -1, max: 12 }) }));
