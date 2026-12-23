import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeIntercalar } from './mesa.ts';
import type { Accion } from './tipos.ts';

const hilo = fc.integer({ min: 0, max: 5 });
const escritura = fc.oneof(
  fc.constant(null),
  fc.constantFrom('variable-x/inicial', 'variable-y/inicial', 'variable-n/inicial', 'nada'),
  fc
    .record({ de: fc.integer({ min: 1, max: 4 }), linea: fc.integer({ min: 1, max: 4 }) })
    .map(({ de, linea }) => `hilo-${de}/linea-${linea}`),
);

probarAccionesDelLector(
  mesaDeIntercalar,
  fc.oneof(
    fc.tuple(hilo, escritura).map(([quien, con]): Accion => ({ tipo: 'avanzar', hilo: quien, con })),
    hilo.map((quien): Accion => ({ tipo: 'terminar', hilo: quien })),
  ),
);
