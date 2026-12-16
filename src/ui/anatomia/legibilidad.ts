/**
 * Sin JavaScript, un rótulo que en pantalla mediría menos de 11 píxeles se esconde con una consulta de
 * contenedor: el dibujo sabe a qué anchura deja de leerse cada cuerpo de letra. Con JavaScript lo
 * decide el controlador, que además sabe cuánto se ha acercado la cámara.
 */
import { cuerposDe } from '../dibujo/pintar.tsx';
import type { Escena } from '../dibujo/escena.ts';
import { anchoMinimoDe, LETRA_MINIMA } from './LaminaViva.tsx';

export function estiloDeLegibilidad(escena: Escena, lamina: string): string {
  const dentro = `.lamina[data-lamina="${lamina}"]:not([data-viva])`;
  // El dibujo nunca es más estrecho que su anchura mínima: lo que se lee a esa anchura se lee siempre.
  const minimo = anchoMinimoDe(escena);
  return cuerposDe(escena)
    .map((cuerpo) => ({ cuerpo, umbral: Math.ceil((LETRA_MINIMA * escena.ancho) / cuerpo) }))
    .filter(({ umbral }) => umbral > minimo)
    .map(
      ({ cuerpo, umbral }) =>
        `@container (width < ${String(umbral)}px){${dentro} [data-cuerpo="${String(cuerpo)}"]{visibility:hidden}}`,
    )
    .join('');
}
