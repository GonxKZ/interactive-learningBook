/**
 * Lo que comparten los textos de este laboratorio: cantidades, tamaños, listas y direcciones, que van en
 * hexadecimal y en grupos de cuatro.
 */
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';

const FINO = '\u202f';
const KIB = 1024;

export { numeroEscrito as numero };

/** Con dos cifras tras la coma como mucho: «15,26», «12». */
export const conDosDecimales = escritor({ maximumFractionDigits: 2 });
const conUnDecimal = escritor({ maximumFractionDigits: 1 });

/** «1 byte», «8 bytes». */
export const cantidad = (cuantos: number, uno: string, varios: string): string =>
  `${numeroEscrito(cuantos)} ${cuantos === 1 ? uno : varios}`;

const UNIDADES = [
  { bytes: KIB ** 3, nombre: 'GiB' },
  { bytes: KIB ** 2, nombre: 'MiB' },
  { bytes: KIB, nombre: 'KiB' },
] as const;

/** Un tamaño en la unidad en la que mejor se lee: «24 bytes», «132 KiB», «38,1 MiB». */
export function tamano(bytes: number): string {
  const unidad = UNIDADES.find((una) => bytes >= una.bytes);
  return unidad === undefined
    ? cantidad(bytes, 'byte', 'bytes')
    : `${conUnDecimal(bytes / unidad.bytes)} ${unidad.nombre}`;
}

/** «0x5555 5555 6000». */
export const hexadecimal = (direccion: number): string =>
  `0x${direccion.toString(16).replace(/\B(?=(?:[0-9a-f]{4})+$)/gu, FINO)}`;

/** «a, b y c», con «e» delante de una palabra que empieza por el sonido i. */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  if (partes.length === 1) return ultima;
  const y = /^(?:i|hi(?!e))/iu.test(ultima) ? 'e' : 'y';
  return `${partes.slice(0, -1).join(', ')} ${y} ${ultima}`;
}
