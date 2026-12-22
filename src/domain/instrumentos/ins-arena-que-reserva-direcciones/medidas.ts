/** Las medidas de la arena, que son las del programa del capítulo con una reserva más pequeña. */

export const ALINEACION = 16;
export const PAGINA = 4096;
export const PAGINAS_POR_TRAMO = 16;
/** Lo que se compromete de una vez. */
export const TRAMO = PAGINAS_POR_TRAMO * PAGINA;
export const TRAMOS = 16;
export const RESERVA = TRAMOS * TRAMO;

/** Sube `bytes` hasta el siguiente múltiplo de `multiplo`. */
export const redondear = (bytes: number, multiplo: number): number => Math.ceil(bytes / multiplo) * multiplo;

/** Las páginas en las que cae un objeto, aunque solo ocupe un trozo de la primera o de la última. */
export function paginasDe({
  inicio,
  mide,
}: {
  readonly inicio: number;
  readonly mide: number;
}): readonly number[] {
  const primera = Math.floor(inicio / PAGINA);
  const ultima = Math.floor((inicio + mide - 1) / PAGINA);
  return Array.from({ length: ultima - primera + 1 }, (_, lugar) => primera + lugar);
}

/** Un número como se escribe en español: cuatro cifras juntas y, a partir de cinco, en grupos de tres. */
export const cifra = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');

export const bytes = (cuantos: number): string => `${cifra(cuantos)} byte${cuantos === 1 ? '' : 's'}`;
