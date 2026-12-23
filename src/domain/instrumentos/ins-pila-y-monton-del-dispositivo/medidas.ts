/** La tarjeta del capítulo, una GeForce RTX 4070 Laptop, y las cuentas que salen de ella. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';

export const KIB = 1024;
export const MIB = KIB * KIB;

/** Los hilos que pueden estar en marcha a la vez: 36 SM, 48 warps en cada uno y 32 hilos en cada warp. */
export const HILOS_A_LA_VEZ = 36 * 48 * 32;
const GIB = KIB * MIB;
export const MEMORIA = 8 * GIB;

/** Los marcos que entran sin llenar la pila. La última vez que cabrían justo, el kernel ya se ha gastado algo. */
export const marcosQueCaben = (pila: number, marco: number): number => Math.ceil(pila / marco) - 1;

/** Lo que se aparta para la pila de todos los hilos. */
export const apartadoPara = (pila: number): number => pila * HILOS_A_LA_VEZ;

/** Una cantidad de memoria en la unidad en que sale entera, o en MiB con un decimal. */
export function memoria(bytes: number): string {
  if (bytes >= GIB && bytes % GIB === 0) return `${numeroEscrito(bytes / GIB)} GiB`;
  if (bytes >= MIB) return `${numeroEscrito(Math.round((bytes / MIB) * 10) / 10)} MiB`;
  if (bytes >= KIB && bytes % KIB === 0) return `${numeroEscrito(bytes / KIB)} KiB`;
  return `${numeroEscrito(bytes)} ${bytes === 1 ? 'byte' : 'bytes'}`;
}

export const cuantos = (cantidad: number, uno: string, varios: string): string =>
  `${numeroEscrito(cantidad)} ${cantidad === 1 ? uno : varios}`;

/** Lo que falta para otro marco. Aunque los bytes cuadren, el kernel ya ha gastado algunos. */
export function porQueNoCabe({ pila, marco }: { readonly pila: number; readonly marco: number }): string {
  const quedan = pila - marcosQueCaben(pila, marco) * marco;
  return quedan < marco
    ? `Quedan ${memoria(quedan)} y cada marco gasta ${memoria(marco)}.`
    : `Quedan ${memoria(quedan)}, justo lo que mide un marco, pero el kernel también usa pila.`;
}
