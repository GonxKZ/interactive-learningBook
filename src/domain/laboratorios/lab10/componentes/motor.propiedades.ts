import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '../../../../application/laboratorio/_pruebas/arnes.ts';
import { COMPONENTES } from './componentes.ts';
import type { Accion } from './estado.ts';
import { mesaDeComponentes } from './mesa.ts';

const indices = fc.integer({ min: -1, max: 50 });

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>({ tipo: 'seguir' }, { tipo: 'consultar' }),
  fc
    .tuple(fc.constantFrom('poner' as const, 'quitar' as const), indices, fc.constantFrom(...COMPONENTES))
    .map(([tipo, indice, componente]): Accion => ({ tipo, indice, componente })),
  fc.subarray([...COMPONENTES]).map((componentes): Accion => ({ tipo: 'crear', componentes })),
  indices.map((indice): Accion => ({ tipo: 'destruir', indice })),
  indices.map((indice): Accion => ({ tipo: 'apuntar', indice })),
  fc.nat(7).map((apunte): Accion => ({ tipo: 'usar', apunte })),
  fc.integer({ min: 0, max: 60 }).map((cambios): Accion => ({ tipo: 'rafaga', cambios })),
);

probarAccionesDelLector(mesaDeComponentes, acciones, { historias: 40 });
