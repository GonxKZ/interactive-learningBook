/**
 * Una lista que no cabe entera se desplaza dentro de su sitio. Lo que se está contando tiene que verse: cuando
 * cambia, la lista se mueve lo justo, y la página no se mueve nada.
 *
 * Se hace antes de que el banco mida el dibujo, y así las piezas van de donde estaban a donde han quedado.
 */
import { useRef } from 'react';
import type { RefObject } from 'react';
import { useEfectoDeDibujo } from '../../laboratorio/Lienzos.tsx';

export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/**
 * Hasta dónde hay que desplazar la lista para que se vea ese tramo. Si ya se ve, se queda como está. Si es más largo
 * que el sitio, se ve su principio.
 */
export function desplazamiento(ahora: number, visible: number, { desde, hasta }: Tramo, tapado = 0): number {
  const arriba = Math.max(0, desde - tapado);
  if (arriba < ahora) return arriba;
  return Math.max(ahora, Math.min(arriba, hasta - visible));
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
  useEfectoDeDibujo(() => {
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

/** Para una tira que se desplaza a lo ancho: lo elegido queda siempre en el centro, también si cambia el papel. */
export function useCentrar<Elemento extends HTMLElement>(
  cual: string,
  clave: string | number,
): RefObject<Elemento | null> {
  const tira = useRef<Elemento>(null);
  useEfectoDeDibujo(() => {
    const caja = tira.current;
    if (caja === null) return;
    const centrar = (): void => {
      const suyo = caja.querySelector<HTMLElement>(cual)?.getBoundingClientRect();
      if (suyo === undefined) return;
      const { left, width } = caja.getBoundingClientRect();
      caja.scrollLeft += suyo.left + suyo.width / 2 - left - width / 2;
    };
    centrar();
    const alCambiarElPapel = new ResizeObserver(centrar);
    alCambiarElPapel.observe(caja);
    return () => {
      alCambiarElPapel.disconnect();
    };
  }, [cual, clave]);
  return tira;
}
