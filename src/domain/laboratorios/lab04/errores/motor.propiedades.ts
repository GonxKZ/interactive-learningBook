import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeErrores } from './mesa.ts';
import type { AccionDeErrores } from './motor.ts';
import type { Ancho, Instruccion } from './programa.ts';

const variable = fc.constantFrom('a', 'b', 'nueva', 'a2', 'Mal', '');
const ancho = fc.constantFrom<Ancho>(1, 2, 4);
const desde = fc.oneof(fc.integer({ min: 0, max: 15 }), fc.integer({ min: -24, max: 140 }), fc.constant(0.5));
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    tipo: fc.constant('pedir' as const),
    variable,
    bytes: fc.oneof(fc.integer({ min: 1, max: 40 }), fc.constantFrom(0, 96, 97, 1.5)),
  }),
  fc.record({ tipo: fc.constantFrom('liberar', 'olvidar', 'tomar', 'soltar'), variable }),
  fc.record({ tipo: fc.constant('copiar' as const), de: variable, a: variable }),
  fc.record({
    tipo: fc.constant('escribir' as const),
    variable,
    desde,
    ancho,
    valor: fc.constantFrom(0, 1, 255, 256, -1, 2 ** 32 - 1),
  }),
  fc.record({ tipo: fc.constant('leer' as const), variable, desde, ancho }),
  fc.record({
    tipo: fc.constant('texto' as const),
    variable,
    texto: fc.constantFrom('', 'Ana', 'estratos', 'ñu', 'a'.repeat(41)),
  }),
  fc.record({
    tipo: fc.constant('enlazar' as const),
    en: variable,
    desde: fc.constantFrom(0, 8, 16, 4),
    variable,
  }),
  fc.constant<Instruccion>({ tipo: 'terminar' }),
);
const acciones: fc.Arbitrary<AccionDeErrores> = fc.oneof(
  { weight: 1, arbitrary: fc.constant<AccionDeErrores>({ tipo: 'avanzar' }) },
  { weight: 6, arbitrary: instruccion.map((suya) => ({ tipo: 'ejecutar', instruccion: suya }) as const) },
);

probarAccionesDelLector(mesaDeErrores, acciones, { historias: 40 });
