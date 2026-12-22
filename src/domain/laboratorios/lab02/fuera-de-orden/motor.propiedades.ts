import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeNucleo } from './mesa.ts';
import type { AccionDeNucleo } from './tipos.ts';

probarAccionesDelLector(
  mesaDeNucleo,
  fc.constantFrom<AccionDeNucleo>(
    { tipo: 'ciclo' },
    { tipo: 'hasta-que-pase-algo' },
    { tipo: 'retirar-una' },
    { tipo: 'ejecutar-todo' },
  ),
);
