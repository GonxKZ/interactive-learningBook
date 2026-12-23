/**
 * Lo que no cabe en un dibujo se desliza dentro de su sitio (`banco__desliza`), y lo que cambia en un paso tiene que
 * verse sin buscarlo. Se desliza antes de que el banco mida el dibujo: así cada pieza sale de donde se veía.
 */
import { useRef } from 'react';
import type { RefObject } from 'react';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';

/** Cuánto hay que deslizar un trozo para que se vea entero lo que va de `desde` a `hasta`. */
export function deslizarHasta(
  { arriba, alto }: { readonly arriba: number; readonly alto: number },
  { desde, hasta }: { readonly desde: number; readonly hasta: number },
): number {
  if (desde < arriba || hasta - desde > alto) return desde;
  return hasta > arriba + alto ? hasta - alto : arriba;
}

/** Al dar un paso, desliza el trozo lo justo para que se vea lo que ha cambiado. Fuera del trozo no mueve nada. */
export function useALaVista<Trozo extends HTMLElement>(
  cambiado: string,
  paso: unknown,
): RefObject<Trozo | null> {
  const trozo = useRef<Trozo>(null);
  useEfectoDeDibujo(() => {
    const suyo = trozo.current;
    const cosas = suyo === null ? [] : [...suyo.querySelectorAll(cambiado)];
    if (suyo === null || cosas.length === 0 || suyo.scrollHeight <= suyo.clientHeight) return;
    const cero = suyo.getBoundingClientRect().top - suyo.scrollTop;
    const cajas = cosas.map((una) => una.getBoundingClientRect());
    suyo.scrollTop = deslizarHasta(
      { arriba: suyo.scrollTop, alto: suyo.clientHeight },
      {
        desde: Math.min(...cajas.map(({ top }) => top)) - cero,
        hasta: Math.max(...cajas.map(({ bottom }) => bottom)) - cero,
      },
    );
  }, [cambiado, paso]);
  return trozo;
}
