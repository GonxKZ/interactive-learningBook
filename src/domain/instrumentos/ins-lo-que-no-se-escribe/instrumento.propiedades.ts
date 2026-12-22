import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLoQueNoSeEscribe } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { LENGUAJES } from './programas.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({
    tipo: fc.constant('cambiar-de-lenguaje' as const),
    a: fc.constantFrom(...LENGUAJES),
  }),
  fc.record({ tipo: fc.constant('ensenar-lo-callado' as const), si: fc.boolean() }),
);

probarAccionesDelLector(mesaDeLoQueNoSeEscribe, acciones);
