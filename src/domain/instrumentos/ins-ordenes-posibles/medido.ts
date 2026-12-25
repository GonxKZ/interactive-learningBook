/**
 * Lo que dio cada línea al compilarla sin optimizar y ejecutarla. Está grabado en el ejemplo
 * `orden-de-evaluacion/lineas-del-instrumento`, y una prueba compara las dos cosas.
 */
import type { Edicion, IdExpresion } from './estado.ts';

export const COMPILADORES = { gcc: 'GCC 15.2', clang: 'Clang 21.1' } as const;
export type Compilador = keyof typeof COMPILADORES;
type LoQueDan = Readonly<Record<Compilador, string>>;

const dan = (gcc: string, clang = gcc): LoQueDan => ({ gcc, clang });
/** Lo mismo con las reglas de las dos ediciones. */
const igual = (gcc: string, clang = gcc): Readonly<Record<Edicion, LoQueDan>> => ({
  cpp14: dan(gcc, clang),
  cpp17: dan(gcc, clang),
});

export const MEDIDO: Readonly<Record<IdExpresion, Readonly<Record<Edicion, LoQueDan>>>> = {
  'dos-incrementos': igual('3 3', '2 3'),
  'dos-recursos': igual('no se pierde nada'),
  puntos: igual('110', '101'),
  casilla: igual('{0: 0}'),
  'tres-llamadas': igual('a b c = 14'),
  'suma-numeros': igual('a b'),
  'suma-clase': igual('b a', 'a b'),
  'argumentos-numeros': igual('b a', 'a b'),
  'argumentos-clase': igual('b a', 'a b'),
  'desplaza-numeros': igual('a b'),
  'desplaza-clase': igual('a b'),
  // El mismo GCC cambia de orden al cambiar de edición.
  'asigna-numeros': { cpp14: dan('a b', 'b a'), cpp17: dan('b a') },
  'asigna-clase': { cpp14: dan('a b', 'b a'), cpp17: dan('b a') },
  'y-numeros': igual('a b'),
  'y-clase': igual('a b'),
  'coma-numeros': igual('a b'),
  'coma-clase': igual('a b'),
};
