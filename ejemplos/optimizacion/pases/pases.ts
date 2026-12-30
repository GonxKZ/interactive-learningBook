// Los pases, por su nombre.
import { bucles } from './bucles.ts';
import { caminos } from './caminos.ts';
import { constantes } from './constantes.ts';
import type { Funcion } from './ir.ts';
import { muertas, sinUso } from './muertas.ts';
import { valores } from './valores.ts';

export const PASES = [
  'constantes',
  'valores',
  'bucles',
  'muertas',
  'caminos',
];

const TODOS: Record<string, (funcion: Funcion) => Funcion> = {
  constantes,
  valores,
  bucles: (funcion) => bucles(funcion),
  muertas,
  caminos: (funcion) => caminos(funcion),
  // Dos que no conviene usar.
  'sin-uso': sinUso,
  'bucles-sin-mirar': (funcion) => bucles(funcion, true),
};

export function pasa(funcion: Funcion, pase: string): Funcion {
  const hace = TODOS[pase];
  if (hace === undefined) throw new Error(`no hay un pase «${pase}»`);
  return hace(structuredClone(funcion));
}
