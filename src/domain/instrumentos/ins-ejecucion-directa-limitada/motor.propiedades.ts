import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLasTresPiezas } from './instrumento.ts';

probarAccionesDelLector(mesaDeLasTresPiezas, fc.record({ tipo: fc.constantFrom('paso', 'tecla') }));
