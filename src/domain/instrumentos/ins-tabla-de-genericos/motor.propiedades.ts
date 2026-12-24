import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '../../../application/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosGenericos } from './instrumento.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(
  mesaDeLosGenericos,
  fc.constantFrom<Accion>({ tipo: 'avanzar' }, { tipo: 'avanzar' }, { tipo: 'colar' }),
  { historias: 60 },
);
