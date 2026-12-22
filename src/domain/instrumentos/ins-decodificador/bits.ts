import type { Campo, Tramo } from './tipos.ts';

/** Los bits de `alto` a `bajo` de una palabra de hasta 32 bits, como número sin signo. */
export const trozo = (palabra: number, alto: number, bajo: number): number =>
  Math.floor((palabra >>> 0) / 2 ** bajo) % 2 ** (alto - bajo + 1);

export const conSigno = (valor: number, ancho: number): number =>
  valor >= 2 ** (ancho - 1) ? valor - 2 ** ancho : valor;

/** Une trozos de un inmediato repartido: cada uno lleva sus bits de origen y el peso de su bit más bajo. */
export const juntar = (palabra: number, trozos: readonly (readonly [number, number, number])[]): number =>
  trozos.reduce((suma, [alto, bajo, peso]) => suma + trozo(palabra, alto, bajo) * 2 ** peso, 0);

/** Los bytes como número, con el primero en el sitio de menos peso. */
export const palabraDe = (bytes: readonly number[]): number =>
  bytes.reduce((suma, byte, lugar) => suma + byte * 2 ** (8 * lugar), 0);

const bit = (bytes: readonly number[], posicion: number): string =>
  String(((bytes[posicion >> 3] ?? 0) >> (posicion & 7)) & 1);

const bitsDe = (bytes: readonly number[], tramos: readonly Tramo[]): string =>
  tramos
    .flatMap(({ alto, bajo }) =>
      Array.from({ length: alto - bajo + 1 }, (_, lugar) => bit(bytes, alto - lugar)),
    )
    .join('');

type Parejas = readonly [readonly [number, number], ...(readonly [number, number])[]];

/** Un campo de una instrucción: de qué bits se compone y qué quiere decir lo que hay en ellos. */
export function campo(
  bytes: readonly number[],
  id: string,
  nombre: string,
  [primera, ...resto]: Parejas,
  significa: string,
): Campo {
  const tramoDe = ([alto, bajo]: readonly [number, number]): Tramo => ({ alto, bajo });
  const tramos = [tramoDe(primera), ...resto.map(tramoDe)] as const;
  return { id, nombre, tramos, bits: bitsDe(bytes, tramos), significa };
}

/** Una dirección de 64 bits, dando la vuelta si se pasa. */
export const direccionEn = (origen: bigint, distancia: number): bigint =>
  BigInt.asUintN(64, origen + BigInt(distancia));

export const hexadecimal = (valor: bigint): string => `0x${valor.toString(16)}`;

/** El elemento de una lista, contando desde cero. Los campos de bits nunca se salen de sus tablas. */
export const de = (lista: readonly string[], lugar: number): string => lista[lugar] ?? '';
