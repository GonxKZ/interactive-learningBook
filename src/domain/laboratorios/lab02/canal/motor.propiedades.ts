import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeCanal } from './mesa.ts';
import type { AccionDeCanal } from './tipos.ts';

probarAccionesDelLector(
  mesaDeCanal,
  fc.constantFrom<AccionDeCanal>({ tipo: 'ciclo' }, { tipo: 'retirar-una' }, { tipo: 'ejecutar-todo' }),
);
