/** Los fotogramas de cada parada: el apaisado, el cuadrado para una página estrecha y el del papel, en tinta. */
import type { ImageMetadata } from 'astro';

const IMAGENES = import.meta.glob<ImageMetadata>('./paradas/*.avif', { eager: true, import: 'default' });

export function imagenDe(id: string, cual: 'ancha' | 'cuadrada' | 'tinta'): ImageMetadata {
  const imagen = IMAGENES[`./paradas/${id}-${cual}.avif`];
  if (imagen === undefined) throw new Error(`Falta la imagen «${id}-${cual}»`);
  return imagen;
}

/** La que se ve depende de la forma del hueco: en una página estrecha la cámara se aparta para que quepa lo mismo. */
export const encuadres = (id: string): string =>
  (['ancha', 'cuadrada'] as const).map((cual) => `--${cual}:url('${imagenDe(id, cual).src}')`).join(';');
