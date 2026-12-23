/** Qué hay en cada página de la arena y por dónde va cada cosa dentro de su casilla. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import {
  PAGINA,
  RESERVA,
  cifra,
  paginasDe,
} from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/medidas.ts';

/** Un trozo de la página, de 0, donde empieza, a 1, donde acaba. */
export interface Trozo {
  readonly letra: string;
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que ocupa cada objeto en una página, en orden. */
export function trozosDe(objetos: Estado['objetos'], pagina: number): readonly Trozo[] {
  const principio = pagina * PAGINA;
  return objetos.flatMap(({ letra, inicio, mide }) => {
    const desde = Math.max(0, (inicio - principio) / PAGINA);
    const hasta = Math.min(1, (inicio + mide - principio) / PAGINA);
    return desde < hasta ? [{ letra, desde, hasta }] : [];
  });
}

/** Las letras que caben en una casilla. */
const CABEN = 3;

/** Los nombres de los objetos de una página o, si no caben, cuántos son. */
export function nombresEn(trozos: readonly Trozo[]): string {
  const juntos = trozos.map(({ letra }) => letra).join('');
  return juntos.length <= CABEN ? juntos : `×${trozos.length}`;
}

/** En qué punto de una página cae un byte, si es en esa. El final de la reserva es el final de la última. */
export function puntoEn(byte: number | null, pagina: number): number | null {
  if (byte === null) return null;
  const donde = byte === RESERVA ? RESERVA - 1 : byte;
  return Math.floor(donde / PAGINA) === pagina ? (byte - pagina * PAGINA) / PAGINA : null;
}

/** Qué parte de la reserva es, en tanto por ciento. */
export const parteDe = (cuantos: number): number => (cuantos / RESERVA) * 100;

const KIB = 1024;

/** Lo que mide un objeto, en lo que mejor se lea: `100 B`, `512 KiB`. */
export const loQueMide = (cuantos: number): string =>
  cuantos >= KIB && cuantos % KIB === 0 ? `${cifra(cuantos / KIB)} KiB` : `${cifra(cuantos)} B`;

/** Las páginas en las que acaba de pasar algo, de la primera a la última. */
export function dondeHaPasado(sucesos: readonly Suceso[], { avance }: Estado): readonly [number, number] {
  const enElAvance = Math.min(RESERVA - 1, avance) / PAGINA;
  let donde: readonly number[] = [Math.floor(enElAvance)];
  for (const suceso of sucesos) {
    if (suceso.tipo === 'pide') donde = paginasDe(suceso.objeto);
    else if (suceso.tipo === 'escribe')
      donde = suceso.nuevas.length > 0 ? suceso.nuevas : paginasDe(suceso.objeto);
    else if (suceso.tipo === 'entrega') donde = suceso.paginas;
  }
  return [donde[0] ?? 0, donde.at(-1) ?? 0];
}

interface Franja {
  readonly arriba: number;
  readonly abajo: number;
}

/** Cuánto hay que correr la hoja, y nada más, para que se vea lo que ha pasado. Si no cabe, desde su principio. */
export function asomar(corrida: number, { arriba, abajo }: Franja, alto: number): number {
  if (arriba < corrida || abajo - arriba > alto) return Math.max(0, arriba);
  return Math.max(corrida, abajo - alto);
}
