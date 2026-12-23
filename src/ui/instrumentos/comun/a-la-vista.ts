/**
 * Lo que no cabe en un dibujo se desliza dentro de su sitio (`banco__desliza`), y lo que cambia en un paso tiene que
 * verse sin buscarlo. Se desliza antes de que el banco mida el dibujo: así cada pieza sale de donde se veía.
 */
import { useRef } from 'react';
import type { RefObject } from 'react';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';

/** Cuánto hay que deslizar un trozo para que se vea entero lo que va de `desde` a `hasta`. */
export function deslizarHasta(
  { visto, largo }: { readonly visto: number; readonly largo: number },
  { desde, hasta }: { readonly desde: number; readonly hasta: number },
): number {
  if (desde < visto || hasta - desde > largo) return desde;
  return hasta > visto + largo ? hasta - largo : visto;
}

/**
 * Al dar un paso, desliza el trozo lo justo para que se vea lo que ha cambiado. Fuera del trozo no mueve nada. Si lo
 * que no cabe está debajo, baja; si está en la página de al lado, la pasa.
 */
export function useALaVista<Trozo extends HTMLElement>(
  cambiado: string,
  paso: unknown,
): RefObject<Trozo | null> {
  const trozo = useRef<Trozo>(null);
  useEfectoDeDibujo(() => {
    const suyo = trozo.current;
    const cosas = suyo === null ? [] : [...suyo.querySelectorAll(cambiado)];
    if (suyo === null || cosas.length === 0) return;
    const { top, left } = suyo.getBoundingClientRect();
    const cajas = cosas.map((una) => una.getBoundingClientRect());
    if (suyo.scrollHeight > suyo.clientHeight) {
      const cero = top - suyo.scrollTop;
      suyo.scrollTop = deslizarHasta(
        { visto: suyo.scrollTop, largo: suyo.clientHeight },
        {
          desde: Math.min(...cajas.map((caja) => caja.top)) - cero,
          hasta: Math.max(...cajas.map((caja) => caja.bottom)) - cero,
        },
      );
    } else if (suyo.scrollWidth > suyo.clientWidth) {
      const cero = left - suyo.scrollLeft;
      suyo.scrollLeft = deslizarHasta(
        { visto: suyo.scrollLeft, largo: suyo.clientWidth },
        {
          desde: Math.min(...cajas.map((caja) => caja.left)) - cero,
          hasta: Math.max(...cajas.map((caja) => caja.right)) - cero,
        },
      );
    }
  }, [cambiado, paso]);
  return trozo;
}
