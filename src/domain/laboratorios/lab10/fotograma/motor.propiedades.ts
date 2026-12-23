import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '../../../../application/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { EFECTOS, PASES } from './grafo.ts';
import { mesaDelFotograma } from './mesa.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant<Accion>({ tipo: 'seguir' }) },
  fc.constantFrom(...EFECTOS).map((efecto): Accion => ({ tipo: 'efecto', efecto })),
  fc
    .tuple(fc.constantFrom('adelantar' as const, 'retrasar' as const), fc.constantFrom(...PASES))
    .map(([tipo, pase]): Accion => ({ tipo, pase })),
  fc
    .constantFrom('sin-compartir' as const, 'segun-llegan' as const, 'grandes-primero' as const)
    .map((reparto): Accion => ({ tipo: 'repartir', reparto })),
  fc
    .constantFrom('geometria/iluminar/normales', 'difuminar/iluminar/oclusion-suave', 'ninguna')
    .map((barrera): Accion => ({ tipo: 'barrera', barrera })),
);

probarAccionesDelLector(mesaDelFotograma, acciones, { historias: 40 });
