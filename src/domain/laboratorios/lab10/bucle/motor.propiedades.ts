import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '../../../../application/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDelBucle } from './mesa.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>({ tipo: 'seguir' }, { tipo: 'pulsar' }),
  fc.integer({ min: 0, max: 600_000 }).map((dura): Accion => ({ tipo: 'tiron', dura })),
);

probarAccionesDelLector(mesaDelBucle, acciones, { historias: 40 });
