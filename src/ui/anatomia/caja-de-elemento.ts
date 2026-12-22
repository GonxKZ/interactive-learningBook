import type { Caja } from '#dominio/anatomia/geometria.ts';

/** Lo que ocupa un elemento en la ventana. */
export function cajaDeElemento(elemento: Element): Caja {
  const { x, y, width, height } = elemento.getBoundingClientRect();
  return { x, y, ancho: width, alto: height };
}
