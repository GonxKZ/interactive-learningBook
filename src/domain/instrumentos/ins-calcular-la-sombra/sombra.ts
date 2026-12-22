/**
 * La memoria sombra de AddressSanitizer en x86-64, para bloques pequeños pedidos seguidos y del mismo
 * tamaño, que es como los pone uno al lado de otro.
 *
 * Una posición es la distancia al primer byte del primer bloque. Las de su zona roja son negativas. Un
 * grano son los ocho bytes que describe un byte de la sombra.
 *
 * `pruebas/calcular-la-sombra` compara este modelo con la sombra y los avisos de GCC 15.2 y Clang 21.
 */

export const GRANO = 8;
/** Lo que se suma a la dirección, ya dividida entre ocho, para llegar a su sombra. */
export const DESPLAZAMIENTO = 0x7fff8000;

/** Valores del byte de sombra. De 0 a 7 dicen cuántos bytes del grupo se pueden tocar, y el 0 son todos. */
export const ZONA_ROJA = 0xfa;
export const LIBERADO = 0xfd;
/** Los valores con el bit de más peso encendido son negativos, y ninguno de sus ocho bytes se puede tocar. */
export const esNegativo = (valor: number): boolean => valor >= 0x80;

/** Qué ha sido del primer bloque. */
export type Vida = 'vivo' | 'en-cuarentena' | 'entregado-a-otro';

export const TAMANOS_DE_ACCESO = [1, 2, 4, 8] as const;
export type TamanoDeAcceso = (typeof TAMANOS_DE_ACCESO)[number];

export interface Montaje {
  /** Bytes que se piden en cada `malloc`. */
  readonly bytes: number;
  readonly bloques: number;
  readonly vida: Vida;
}

export interface Acceso {
  /** Posición del primer byte que toca. */
  readonly desde: number;
  readonly tamano: TamanoDeAcceso;
}

const haciaArriba = (numero: number, multiplo: number): number => Math.ceil(numero / multiplo) * multiplo;

/** Los bytes de zona roja que ASan pone delante de un bloque: más cuanto mayor es el bloque. */
export function zonaDelante(bytes: number): number {
  if (bytes <= 48) return 16;
  return bytes <= 96 ? 32 : 64;
}

/** De un bloque al siguiente. Reparte trozos de tamaños fijos, y lo que sobra del trozo es zona roja. */
export function distanciaEntreBloques(bytes: number): number {
  const minimo = haciaArriba(bytes, GRANO) + zonaDelante(bytes);
  return haciaArriba(minimo, minimo <= 256 ? 16 : 64);
}

/** Dónde empieza a repartir ASan cuando se apaga la aleatorización de direcciones. Si no, cambia cada vez. */
const PRINCIPIO_DEL_REPARTO = 0x7bfff67e0000;

/** Dónde está el primer byte del primer bloque. Cada tamaño de trozo tiene su región de direcciones. */
export function direccionDelPrimero(bytes: number): number {
  const trozo = distanciaEntreBloques(bytes);
  const clase = trozo <= 256 ? trozo / 16 : 16 + (trozo - 256) / 64;
  return PRINCIPIO_DEL_REPARTO + clase * 2 ** 36 + zonaDelante(bytes);
}

export const direccionDe = (montaje: Montaje, posicion: number): number =>
  direccionDelPrimero(montaje.bytes) + posicion;

export const direccionDeSombra = (direccion: number): number =>
  Math.floor(direccion / GRANO) + DESPLAZAMIENTO;

/** En qué bloque cae una posición, contando desde 0, o `null` si no es de ninguno. */
export function bloqueDe({ bytes, bloques }: Montaje, posicion: number): number | null {
  const bloque = Math.floor(posicion / distanciaEntreBloques(bytes));
  if (bloque < 0 || bloque >= bloques) return null;
  return posicion - bloque * distanciaEntreBloques(bytes) < bytes ? bloque : null;
}

/** El byte de sombra del grupo en el que cae una posición. */
export function valorDeSombra(montaje: Montaje, posicion: number): number {
  const principio = Math.floor(posicion / GRANO) * GRANO;
  const bloque = bloqueDe(montaje, principio);
  if (bloque === null) return ZONA_ROJA;
  if (bloque === 0 && montaje.vida === 'en-cuarentena') return LIBERADO;
  const quedan = montaje.bytes - (principio - bloque * distanciaEntreBloques(montaje.bytes));
  return quedan >= GRANO ? 0 : quedan;
}

/** Hasta qué byte del grupo llega el acceso, contando desde 1. Puede pasar de ocho. */
export const llegaHasta = ({ desde, tamano }: Acceso): number =>
  desde - Math.floor(desde / GRANO) * GRANO + tamano;

/** La comprobación que el compilador mete delante de cada acceso. Solo mira un byte de sombra. */
export function avisa(valor: number, acceso: Acceso): boolean {
  if (valor === 0) return false;
  return esNegativo(valor) || llegaHasta(acceso) > valor;
}

export const seSale = ({ bytes }: Montaje, { desde, tamano }: Acceso): boolean =>
  desde < 0 || desde + tamano > bytes;

/** ¿Es un error? El puntero salió del primer bloque, así que solo valen los bytes de ese y mientras viva. */
export const esUnError = (montaje: Montaje, acceso: Acceso): boolean =>
  montaje.vida !== 'vivo' || seSale(montaje, acceso);

export const estaAlineado = ({ desde, tamano }: Acceso): boolean => desde % tamano === 0;

/** ¿Toca algún byte que no es de ningún bloque? */
export const tocaZonaRoja = (montaje: Montaje, { desde, tamano }: Acceso): boolean =>
  Array.from({ length: tamano }, (_, i) => desde + i).some((byte) => bloqueDe(montaje, byte) === null);
