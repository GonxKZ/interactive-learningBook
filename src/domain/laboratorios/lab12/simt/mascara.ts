/** Una máscara de carriles activos: un entero de 32 bits con el del carril 0 abajo, como `__activemask()`. */
import { CARRILES } from '../comun/bancos.ts';

export const NINGUNO = 0;

export const mascaraDe = (carriles: Iterable<number>): number => {
  let mascara = NINGUNO;
  for (const carril of carriles) mascara |= 1 << carril;
  return mascara >>> 0;
};

export const esta = (mascara: number, carril: number): boolean => ((mascara >>> carril) & 1) === 1;

export const carrilesDe = (mascara: number): readonly number[] =>
  Array.from({ length: CARRILES }, (_, carril) => carril).filter((carril) => esta(mascara, carril));

export const juntar = (una: number, otra: number): number => (una | otra) >>> 0;

export const quitar = (de: number, estos: number): number => (de & ~estos) >>> 0;

export const contar = (mascara: number): number => carrilesDe(mascara).length;
