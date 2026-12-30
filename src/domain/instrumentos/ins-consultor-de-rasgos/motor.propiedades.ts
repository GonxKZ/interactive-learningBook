import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDeRasgos } from './instrumento.ts';

probarAccionesDelLector(mesaDeRasgos, fc.constantFrom<Accion>({ tipo: 'preguntar' }, { tipo: 'quitar' }));
