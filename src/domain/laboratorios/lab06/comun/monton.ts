/**
 * Lo que ocupa de verdad un bloque pedido con `malloc` a la glibc en x86-64.
 *
 * Cada trozo lleva delante una palabra de ocho bytes con su tamaño, y el tamaño se redondea a
 * dieciséis con un mínimo de treinta y dos. El bit más bajo de esa palabra dice si el trozo anterior
 * está en uso; cuando los bloques se piden seguidos y nadie libera ninguno, siempre lo está.
 */
import { alinear } from './c.ts';

const CABECERA = 8;
const TROZO_MINIMO = 32;
const ANTERIOR_EN_USO = 1n;

export function trozoDeMalloc(pedido: number): number {
  return Math.max(TROZO_MINIMO, alinear(pedido + CABECERA, 16));
}

export interface Bloque {
  /** Lo que devuelve `malloc`. */
  readonly direccion: bigint;
  readonly pedido: number;
  readonly trozo: number;
  /** La palabra que queda ocho bytes antes de la dirección. */
  readonly cabecera: bigint;
}

/** Bloques pedidos uno detrás de otro, sin liberar ninguno, a partir del primero. */
export function pedirSeguidos(primera: bigint, pedidos: readonly number[]): readonly Bloque[] {
  let direccion = primera;
  return pedidos.map((pedido) => {
    const trozo = trozoDeMalloc(pedido);
    const bloque = { direccion, pedido, trozo, cabecera: BigInt(trozo) | ANTERIOR_EN_USO };
    direccion += BigInt(trozo);
    return bloque;
  });
}
