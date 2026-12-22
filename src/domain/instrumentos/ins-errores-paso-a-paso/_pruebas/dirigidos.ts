/**
 * Programas escritos a propósito para llegar a donde los del azar no llegan casi nunca: listas llenas,
 * bloques que no caben en ellas, cabeceras vecinas imposibles y enlaces que llevan fuera del montón.
 */
import { copiar, liberar, pedir } from '../programa.ts';
import type { Programa } from '../programa.ts';

export interface Dirigido {
  readonly nombre: string;
  readonly programa: Programa;
}

/** Nueve letras llegan al byte 8 del bloque, donde está la clave, y la estropean. */
const TAPAR_LA_CLAVE = 'x'.repeat(9);

/** Dieciséis letras seguidas: una por cada valor de los cuatro bits que deciden si un enlace está alineado. */
const DE_ARROBA_A_O = Array.from({ length: 16 }, (_, i) => String.fromCodePoint(0x40 + i));

const conElVecino = (escrito: string): Programa => [
  pedir('a', 1048),
  pedir('b', 24),
  copiar('a', 'x'.repeat(1048) + escrito),
  liberar('a'),
];

const conElEnlace = (escrito: string): Programa => [
  pedir('a', 24),
  pedir('b', 24),
  liberar('a'),
  liberar('b'),
  copiar('b', escrito),
  pedir('a', 24),
  pedir('b', 24),
];

export const DIRIGIDOS: readonly Dirigido[] = [
  {
    nombre: 'una lista solo tiene dieciséis huecos',
    programa: [
      pedir('a', 24),
      pedir('b', 24),
      ...Array.from({ length: 17 }, () => [liberar('a'), copiar('a', TAPAR_LA_CLAVE)]).flat(),
    ],
  },
  {
    nombre: 'el bloque más grande que cabe en las listas',
    programa: [pedir('a', 1032), pedir('b', 24), liberar('a'), pedir('c', 1032)],
  },
  { nombre: 'un bloque que ya no cabe en las listas', programa: conElVecino('') },
  { nombre: 'al lado hay un bloque de más de mil millones de bytes', programa: conElVecino('aaaa') },
  { nombre: 'al lado hay un bloque de cero bytes', programa: conElVecino('\u0001') },
  { nombre: 'al lado hay un bloque de 16 bytes', programa: conElVecino('\u0011') },
  { nombre: 'al lado dicen que este ya está libre', programa: conElVecino('\u0010') },
  {
    nombre: 'la cima está rota y hay que crear las listas',
    programa: [pedir('a', 24), copiar('a', 'La Reina de los Siete Mares'), liberar('a')],
  },
  {
    nombre: 'una lista que se muerde la cola',
    programa: [
      pedir('a', 24),
      pedir('b', 24),
      liberar('b'),
      liberar('a'),
      copiar('a', TAPAR_LA_CLAVE),
      liberar('a'),
      liberar('b'),
    ],
  },
  ...DE_ARROBA_A_O.flatMap((letra): Dirigido[] => [
    { nombre: `un enlace que empieza por ${letra}`, programa: conElEnlace(letra) },
    { nombre: `un enlace con ocho ${letra}`, programa: conElEnlace(letra.repeat(8)) },
  ]),
];
