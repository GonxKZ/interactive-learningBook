/** Lo que ocupa cada franja: por figura y una sola vez por tipo. */
import type { Franja } from './maquina.ts';

/** La lista y las figuras, con lo que `malloc` añade a cada trozo. */
export function memoriaDeLosDatos({ id, mundo }: Franja): number {
  const sueltos = mundo.bloques.filter(
    ({ padre, papel }) => padre === id && (papel === 'lista' || papel === 'objeto'),
  );
  const deMalloc = mundo.palabras.filter(
    ({ bloque, papel }) =>
      (papel === 'trozo' || papel === 'sobrante') && sueltos.some((uno) => uno.id === bloque),
  );
  return sueltos.reduce((suma, { tamano }) => suma + tamano, 0) + 8 * deMalloc.length;
}

/** Las tablas, las clases y los métodos. No crecen con el número de figuras. */
export const memoriaDeLosTipos = ({ id, mundo }: Franja): number =>
  mundo.bloques
    .filter(
      ({ padre, papel }) => padre === id && (papel === 'tabla' || papel === 'clase' || papel === 'metodo'),
    )
    .reduce((suma, { tamano }) => suma + tamano, 0);

/** Cuánto mide cada objeto de una figura, sin contar lo que añade `malloc`. */
export const tamanoDelObjeto = ({ mundo }: Franja, numero: number): number =>
  mundo.bloques.filter(({ papel }) => papel === 'objeto')[numero - 1]?.tamano ?? 0;

/** Cuántos bucles distintos ha escrito el compilador. */
export const copiasDelBucle = ({ mundo }: Franja): number =>
  mundo.funciones.filter(({ papel }) => papel === 'bucle').length;
