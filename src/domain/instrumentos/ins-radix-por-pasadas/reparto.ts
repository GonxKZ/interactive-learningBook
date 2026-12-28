/** Un reparto por cifras, con los tres bucles de `repartir` en `radix.hpp`: contar, sumar lo de antes y colocar. */

/** 0 son las unidades, 1 las decenas y 2 las centenas. */
export type Cifra = 0 | 1 | 2;
export const MONTONES = 10;

/** Los ocho números del capítulo, como llegan. */
export const COMO_LLEGAN: readonly number[] = [418, 73, 905, 436, 270, 913, 75, 408];

export const cifraDe = (numero: number, cifra: Cifra): number => Math.floor(numero / 10 ** cifra) % 10;

/** Con sus tres cifras, que un 73 es también un 073. */
export const conTresCifras = (numero: number): string => String(numero).padStart(3, '0');

export const vacios = (): readonly number[] => Array.from({ length: MONTONES }, () => 0);

export const conUnoMas = (montones: readonly number[], cual: number): readonly number[] =>
  montones.map((cuantos, lugar) => cuantos + (lugar === cual ? 1 : 0));

/** Cuántos hay de cada cifra. */
export const contar = (numeros: readonly number[], cifra: Cifra): readonly number[] =>
  numeros.reduce((montones, numero) => conUnoMas(montones, cifraDe(numero, cifra)), vacios());

/** Dónde empieza cada montón: detrás de todos los de las cifras más bajas. */
export function sumar(montones: readonly number[]): readonly number[] {
  let llevamos = 0;
  return montones.map((cuantos) => {
    const empieza = llevamos;
    llevamos += cuantos;
    return empieza;
  });
}

/** Si, mirando solo esas cifras, los números están de menor a mayor. */
export function enOrdenPor(numeros: readonly number[], cifras: readonly Cifra[]): boolean {
  const deMasPeso = cifras.toSorted((una, otra) => otra - una);
  const lo = (numero: number): number =>
    deMasPeso.reduce<number>((total, cifra) => total * 10 + cifraDe(numero, cifra), 0);
  return numeros.every((numero, lugar) => lugar === 0 || lo(numeros[lugar - 1] ?? 0) <= lo(numero));
}
