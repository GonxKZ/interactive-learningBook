import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeDosProponentes } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { MAQUINAS, PROPONENTES, VUELTAS } from './paxos.ts';

const maquina = fc.constantFrom(...MAQUINAS);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  {
    weight: 6,
    arbitrary: fc.record({
      tipo: fc.constant('entrega' as const),
      numero: fc.integer({ min: 0, max: PROPONENTES.length * VUELTAS + 1 }),
      maquina,
    }),
  },
  fc.record({ tipo: fc.constant('apaga' as const), maquina }),
);

probarAccionesDelLector(mesaDeDosProponentes, accion);
