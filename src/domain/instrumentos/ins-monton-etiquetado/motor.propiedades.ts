import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelMonton } from './instrumento.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(mesaDelMonton, fc.constant<Accion>({ tipo: 'seguir' }), { historias: 10 });
