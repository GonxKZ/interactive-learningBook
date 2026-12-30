/** Lo que mide el dibujo de una lámina en una ventana de cada ancho, en píxeles. Está medido en Chrome. */
import type { Tamano } from '#dominio/libro/estampas.ts';

interface EnPantalla {
  readonly tamano: Tamano;
  readonly ancho: number;
  readonly alto: number;
  /** Cuerpo del nombre de la pieza en el aire: el de `.capa-de-lamina .rotulo`. */
  readonly letra: number;
}

export const ANCHOS: Readonly<Record<string, EnPantalla>> = {
  320: { tamano: 'estrecho', ancho: 260, alto: 247, letra: 20 },
  390: { tamano: 'estrecho', ancho: 340, alto: 323, letra: 20 },
  768: { tamano: 'estrecho', ancho: 467, alto: 443, letra: 22.1 },
  1366: { tamano: 'ancho', ancho: 1108, alto: 324, letra: 26.9 },
};
