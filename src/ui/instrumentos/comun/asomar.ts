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
 * Dónde empieza una pieza dentro de la caja que se desplaza. Sale del sitio que le da el dibujo y no de lo que se ve:
 * mientras una pieza viaja, en pantalla está todavía en otra parte.
 */
function sitioEn(caja: HTMLElement, pieza: HTMLElement): { readonly x: number; readonly y: number } {
  let [x, y] = [0, 0];
  let una: Element | null = pieza;
  while (una instanceof HTMLElement && una !== caja && caja.contains(una)) {
    x += una.offsetLeft;
    y += una.offsetTop;
    una = una.offsetParent;
  }
  // Una caja sin posición no cuenta para sus piezas, que se miden desde la misma que ella.
  return una === caja
    ? { x, y }
    : { x: x - caja.offsetLeft - caja.clientLeft, y: y - caja.offsetTop - caja.clientTop };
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
    const arriba = sitioEn(caja, suyo).y;
    caja.scrollTop = desplazamiento(
      caja.scrollTop,
      caja.clientHeight,
      { desde: arriba, hasta: arriba + suyo.offsetHeight },
      caja.querySelector<HTMLElement>('[data-fijo]')?.offsetHeight ?? 0,
    );
  }, [cual, clave]);
  return lista;
}

/**
 * Para una tira que se desplaza a lo ancho: lo elegido queda siempre en el centro, también si cambia el papel. Le pone
 * `data-se-corre` para que su hoja de estilo sepa que ya hay un programa que la mueve.
 */
export function useCentrar<Elemento extends HTMLElement>(
  cual: string,
  clave: string | number,
): RefObject<Elemento | null> {
  const tira = useRef<Elemento>(null);
  useEfectoDeDibujo(() => {
    const caja = tira.current;
    if (caja === null) return;
    caja.dataset['seCorre'] = '';
    const centrar = (): void => {
      const suyo = caja.querySelector<HTMLElement>(cual);
      if (suyo !== null) caja.scrollLeft = sitioEn(caja, suyo).x + (suyo.offsetWidth - caja.clientWidth) / 2;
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

/**
 * Para un dibujo con trozos que se deslizan y que, si no cabe, se desliza también entero. Busca en cada uno lo que hay
 * que ver y lo desliza lo justo. `clave` cambia cuando cambia lo que se mira.
 */
export function useSeguir<Elemento extends HTMLElement>(
  cual: string,
  clave: string | number | null,
): RefObject<Elemento | null> {
  const dibujo = useRef<Elemento>(null);
  useEfectoDeDibujo(() => {
    const entero = dibujo.current;
    if (entero === null || clave === null) return;
    const trozos = [entero, ...entero.querySelectorAll<HTMLElement>('.banco__desliza')];
    // De dentro afuera: el sitio de una cosa en el dibujo depende de lo que se haya deslizado su trozo.
    for (const caja of trozos.reverse()) {
      const suyo = caja.querySelector<HTMLElement>(cual);
      if (suyo === null) continue;
      let { x, y } = sitioEn(caja, suyo);
      for (let padre = suyo.parentElement; padre !== null && padre !== caja; padre = padre.parentElement) {
        x -= padre.scrollLeft;
        y -= padre.scrollTop;
      }
      caja.scrollTop = desplazamiento(caja.scrollTop, caja.clientHeight, {
        desde: y,
        hasta: y + suyo.offsetHeight,
      });
      caja.scrollLeft = desplazamiento(caja.scrollLeft, caja.clientWidth, {
        desde: x,
        hasta: x + suyo.offsetWidth,
      });
    }
  }, [cual, clave]);
  return dibujo;
}
