/** Direcciones de 64 bits, que se guardan como `bigint` porque un `number` solo tiene 53 bits exactos. */

const HEXADECIMAL = /^(?:0x)?(?<cifras>[0-9a-f]{1,16})$/u;
const UNIDADES = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'] as const;

/** `0x7f3a12345678`, como en un depurador. */
export const hex = (valor: bigint | number): string => `0x${valor.toString(16)}`;

/** Lee una dirección escrita por el lector; `null` si no lo es o no cabe en 64 bits. */
export function leerDireccion(texto: string): bigint | null {
  const cifras = HEXADECIMAL.exec(texto.trim().toLowerCase().replaceAll('_', ''))?.groups?.['cifras'];
  return cifras === undefined ? null : BigInt(`0x${cifras}`);
}

/** «4 KiB», «2 MiB»: la unidad más grande que da un número entero. */
export function tamano(bytes: number): string {
  let cantidad = bytes;
  let unidad = 0;
  while (unidad < UNIDADES.length - 1 && cantidad >= 1024 && cantidad % 1024 === 0) {
    cantidad /= 1024;
    unidad += 1;
  }
  return `${cantidad} ${UNIDADES[unidad] ?? ''}`;
}

/** ¿Tiene a cero los `bits` más bajos? */
export const esMultiplo = (direccion: bigint, bits: number): boolean =>
  BigInt.asUintN(bits, direccion) === 0n;
