import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePuertas } from './instrumento.ts';
import type { Accion } from './tipos.ts';

const terminal = fc.constantFrom(
  'a',
  'b',
  's',
  'vdd',
  'gnd',
  ...['n1', 'n2', 'p1', 'p2', 'carga-1'].flatMap((id) => [`${id}/mando`, `${id}/arriba`, `${id}/abajo`]),
  'nand-1/a',
  'nand-1/b',
  'nand-1/s',
  'mia-1/s',
  'nadie',
);
const casilla = fc.tuple(fc.integer({ min: -1, max: 9 }), fc.integer({ min: 0, max: 5 }));
const pieza = fc.constantFrom('n1', 'n2', 'p1', 'nand-1', 'm1', 'nadie');

probarAccionesDelLector(
  mesaDePuertas,
  fc.oneof<fc.Arbitrary<Accion>[]>(
    fc.record({
      tipo: fc.constant('entrada'),
      entrada: fc.constantFrom('a', 'b', 'x', 'nadie'),
      mv: fc.constantFrom(0, 1650, 3300, -1, 0.5),
    }),
    fc.record({ tipo: fc.constant('fila'), numero: fc.integer({ min: -1, max: 9 }) }),
    fc.record({ tipo: fc.constantFrom('paso', 'asienta', 'apunta') }),
    fc.record({
      tipo: fc.constant('coloca'),
      clase: fc.constantFrom('nmos', 'pmos', 'trabajo', 'resistencia', 'nand', 'mia', 'raro'),
      en: casilla,
    }),
    fc.record({ tipo: fc.constant('quita'), pieza }),
    fc.record({ tipo: fc.constant('mueve'), pieza, en: casilla }),
    fc.record({ tipo: fc.constantFrom('cablea', 'corta'), desde: terminal, hasta: terminal }),
    fc.record({
      tipo: fc.constant('encierra'),
      caja: fc.constantFrom('mia', 'nand', 'Mal nombre'),
      nombre: fc.constantFrom('Mía', ' '),
    }),
    fc.record({
      tipo: fc.constant('averia'),
      interruptor: fc.constantFrom('n1', 'p1', 'm1/nand-1/p1', 'nadie'),
      averia: fc.constantFrom('abierto', 'cerrado', null),
    }),
  ),
  // La mitad de las historias de costumbre: una escena tiene los 454 transistores de la ALU.
  { historias: 50 },
);
