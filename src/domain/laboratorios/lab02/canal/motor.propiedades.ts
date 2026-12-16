import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeCanal } from './mesa.ts';
import type { AccionDeCanal } from './tipos.ts';

probarMesa(mesaDeCanal);

const accionesDelLector: fc.Arbitrary<AccionDeCanal> = fc.constantFrom<AccionDeCanal>(
  { tipo: 'ciclo' },
  { tipo: 'retirar-una' },
  { tipo: 'ejecutar-todo' },
);

probarAccionesDelLector(mesaDeCanal, accionesDelLector);
