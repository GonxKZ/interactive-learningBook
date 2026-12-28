/** Cómo se ve cada número mientras se parte la lista, y qué dos se acaban de cambiar. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-particion-sin-saltos/motor.ts';

export type Como = 'menor' | 'mayor' | 'por-mirar' | 'pivote';

/** En Lomuto se ha mirado lo que hay antes del dedo, y en Hoare, lo que han pasado los dos. */
const seHaMirado = ({ manera, izquierda, dedo, acabado }: Estado, lugar: number): boolean =>
  acabado || (manera === 'hoare' ? lugar <= izquierda || lugar >= dedo : lugar < dedo);

export function comoVa(estado: Estado, lugar: number): Como {
  const numero = estado.numeros[lugar] ?? 0;
  if (numero === estado.pivote) return 'pivote';
  if (!seHaMirado(estado, lugar)) return 'por-mirar';
  return numero < estado.pivote ? 'menor' : 'mayor';
}

/** Las dos casillas que se han cambiado en este paso. `null` si no se ha movido nada o el número se cambió consigo mismo. */
export function cambiadas({ numeros }: Estado, sucesos: readonly Suceso[]): readonly [number, number] | null {
  const pareja = sucesos.flatMap((suceso): (readonly [number, number])[] => {
    if (suceso.tipo === 'mira' && suceso.cambiaCon !== null) return [[suceso.numero, suceso.cambiaCon]];
    if (suceso.tipo === 'coloca') return [[suceso.pivote, suceso.cambiaCon]];
    return suceso.tipo === 'dedos' && suceso.quedan === null ? [[suceso.izquierda, suceso.derecha]] : [];
  })[0];
  if (pareja === undefined || pareja[0] === pareja[1]) return null;
  const [una = 0, otra = 0] = pareja.map((numero) => numeros.indexOf(numero)).toSorted((a, b) => a - b);
  return [una, otra];
}

/** Por dónde van los dos dedos. Al acabar no hay ninguno. */
export const dedosDe = ({ acabado, izquierda, dedo, numeros }: Estado): readonly number[] =>
  acabado ? [] : [izquierda, dedo].filter((lugar) => lugar >= 0 && lugar < numeros.length);
