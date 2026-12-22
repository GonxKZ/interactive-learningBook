/**
 * Una lista que no cabe entera se desplaza dentro de su sitio. Lo que se está contando tiene que verse: cuando
 * cambia, la lista se mueve lo justo, y la página no se mueve nada.
 */
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Hasta dónde hay que desplazar la lista para que se vea ese tramo. Si ya se ve, se queda como está. */
export function desplazamiento(ahora: number, visible: number, { desde, hasta }: Tramo, tapado = 0): number {
  if (desde - tapado < ahora) return Math.max(0, desde - tapado);
  return Math.max(ahora, hasta - visible);
}

/**
 * Para el elemento que se desplaza. `cual` elige dentro de él lo que tiene que verse, y `clave` cambia cuando cambia
 * lo que se cuenta. Lo que lleve `data-fijo` se queda arriba y tapa lo de debajo.
 */
export function useAsomar<Elemento extends HTMLElement>(
  cual: string,
  clave: string | number | null,
): RefObject<Elemento | null> {
  const lista = useRef<Elemento>(null);
  useEffect(() => {
    const caja = lista.current;
    const suyo = caja?.querySelector<HTMLElement>(cual);
    if (caja === null || suyo === null || suyo === undefined || clave === null) return;
    const arriba = suyo.getBoundingClientRect().top - caja.getBoundingClientRect().top + caja.scrollTop;
    caja.scrollTop = desplazamiento(
      caja.scrollTop,
      caja.clientHeight,
      { desde: arriba, hasta: arriba + suyo.offsetHeight },
      caja.querySelector<HTMLElement>('[data-fijo]')?.offsetHeight ?? 0,
    );
  }, [cual, clave]);
  return lista;
}
