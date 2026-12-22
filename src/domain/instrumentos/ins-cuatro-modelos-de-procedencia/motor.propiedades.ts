import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosCuatroModelos } from './instrumento.ts';
import { ENTEROS, OPERADORES, PUNTEROS, VARIABLES } from './programa.ts';

const puntero = fc.constantFrom(...PUNTEROS);
const entero = fc.constantFrom(...ENTEROS);
const numero = fc.integer({ min: -0x2000, max: 0x2000 });

probarAccionesDelLector(
  mesaDeLosCuatroModelos,
  fc.oneof(
    fc.record({ clase: fc.constant('toma' as const), en: puntero, de: fc.constantFrom(...VARIABLES) }),
    fc.record({
      clase: fc.constant('avanza' as const),
      en: puntero,
      de: puntero,
      pasos: fc.integer({ min: -3, max: 3 }),
    }),
    fc.record({ clase: fc.constant('a-entero' as const), en: entero, de: puntero }),
    fc.record({ clase: fc.constant('a-puntero' as const), en: puntero, de: entero }),
    fc.record({ clase: fc.constant('pone' as const), en: entero, numero }),
    fc.record({
      clase: fc.constant('calcula' as const),
      en: entero,
      izquierda: entero,
      operador: fc.constantFrom(...OPERADORES),
      derecha: fc.oneof(entero, numero),
    }),
    fc.record({ clase: fc.constant('escribe' as const), por: puntero, valor: numero }),
    fc.record({ clase: fc.constant('lee' as const), por: puntero }),
  ),
);
