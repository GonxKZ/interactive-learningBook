/**
 * Dónde se queda la cinta. El sitio de una página lleva el número de su bloque contado desde el principio, y al
 * corregir un capítulo ese número pasa a ser el de otro párrafo. Por eso se apunta también el título que se
 * tenía delante y cuántos bloques había desde él.
 */
import type { Titulo } from './leido.ts';
import { escribirSitio, leerSitio } from './sitio.ts';

export interface Posicion {
  /** El sitio, como va en la dirección. */
  readonly apartado: string;
  readonly titulo?: string;
  readonly tras?: number;
}

/** El apartado al que pertenece el sitio, si no está antes del primero. */
export function situar(sitio: string, titulos: readonly Titulo[]): Posicion {
  const bloque = (leerSitio(sitio)?.bloque ?? 0) - 1;
  const suyo = titulos.findLast((titulo) => titulo.bloque <= bloque);
  return suyo === undefined
    ? { apartado: sitio }
    : { apartado: sitio, titulo: suyo.id, tras: bloque - suyo.bloque };
}

/** Dónde cae hoy, en un capítulo con estos títulos y `total` bloques. Null si ese sitio ya no existe. */
export function dondeCae(
  { apartado, titulo, tras = 0 }: Posicion,
  titulos: readonly Titulo[],
  total: number,
): string | null {
  const escrito = leerSitio(apartado);
  if (escrito === null) return null;
  const cual = titulos.findIndex(({ id }) => id === titulo);
  const suyo = titulos[cual];
  if (suyo === undefined) return escrito.bloque <= total ? apartado : null;
  const ultimo = (titulos[cual + 1]?.bloque ?? total) - 1;
  // Si al apartado le han quitado párrafos, el principio de su último bloque.
  if (suyo.bloque + tras > ultimo) return escribirSitio({ bloque: ultimo + 1, letra: 0 });
  return escribirSitio({ bloque: suyo.bloque + tras + 1, letra: escrito.letra });
}
