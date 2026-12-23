/** Piezas de texto que repiten las narraciones y las piezas de este laboratorio. */
import { escritor } from '#dominio/texto/numeros.ts';
import { recordar } from './recordar.ts';

const conDecimales = (cuantos: number) =>
  escritor({ minimumFractionDigits: cuantos, maximumFractionDigits: cuantos });

/** Preparar un escritor cuesta más que escribir, y se hace una vez para cada uno. */
const ESCRITORES = {
  0: conDecimales(0),
  1: conDecimales(1),
  2: conDecimales(2),
  3: conDecimales(3),
  4: conDecimales(4),
} as const;

export type Decimales = keyof typeof ESCRITORES;

/** En cada paso se vuelven a escribir casi los mismos números: los de las partículas que no se han movido. */
const escribir = recordar(
  (numero: number, decimales: Decimales) => `${numero} ${decimales}`,
  (numero, decimales) => ESCRITORES[decimales](numero),
  4096,
);

/** Un número con los decimales que se pidan, siempre los mismos, para que no baile al cambiar. */
export const cifra = (numero: number, decimales: Decimales = 0): string => escribir(numero, decimales);

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${cifra(cuantos)} ${cuantos === 1 ? uno : varios}`;

const KIB = 1024;
const CON_UN_DECIMAL = escritor({ maximumFractionDigits: 1 });

/** Un tamaño en bytes, KiB o MiB, con un decimal si hace falta. */
export function tamano(bytes: number): string {
  if (bytes < KIB) return contar(bytes, 'byte', 'bytes');
  const [valor, unidad] = bytes < KIB * KIB ? [bytes / KIB, 'KiB'] : [bytes / KIB / KIB, 'MiB'];
  return `${CON_UN_DECIMAL(valor)} ${unidad}`;
}

/** «a, b y c», con «e» delante de una i. */
export function enumerar(cosas: readonly string[]): string {
  const ultima = cosas.at(-1);
  if (ultima === undefined) return '';
  const resto = cosas.slice(0, -1);
  if (resto.length === 0) return ultima;
  return `${resto.join(', ')} ${/^(?:y$|i|hi[^e])/iu.test(ultima) ? 'e' : 'y'} ${ultima}`;
}

export const hexadecimal = (direccion: number): string => `0x${direccion.toString(16)}`;
