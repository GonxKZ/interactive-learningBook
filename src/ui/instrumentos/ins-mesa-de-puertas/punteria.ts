/**
 * Una ayuda para el dedo. Un cable es más estrecho que un dedo, así que el toque que cae a su lado va al que esté más
 * cerca. Con el teclado no hace falta: a los cables se llega como a cualquier otra pieza.
 */
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/** Lo que puede fallar un dedo, en píxeles. */
const LEJOS = [4, 8, 12];

function cableCercano(raiz: Element, x: number, y: number): Element | null {
  for (const lejos of LEJOS)
    for (let vuelta = 0; vuelta < 8; vuelta += 1) {
      const angulo = (vuelta * Math.PI) / 4;
      const alli = document.elementFromPoint(x + lejos * Math.cos(angulo), y + lejos * Math.sin(angulo));
      const cable = alli?.closest('.puertas__hilo') ?? null;
      if (cable !== null && raiz.contains(cable)) return cable;
    }
  return null;
}

/** `alFallar` es lo que pasa si no hay ningún cable cerca: se ha tocado el papel. */
export function usePunteria(raiz: RefObject<Element | null>, alFallar: () => void): void {
  const fallar = useRef(alFallar);
  useEffect(() => {
    fallar.current = alFallar;
  });
  useEffect(() => {
    const suya = raiz.current;
    if (suya === null) return undefined;
    const alTocar = (evento: Event): void => {
      if (!(evento instanceof MouseEvent) || !(evento.target instanceof Element)) return;
      if (evento.target.closest('.puertas__abierta, button, [data-pieza]') !== null) return;
      const cable = cableCercano(suya, evento.clientX, evento.clientY);
      if (cable === null) {
        fallar.current();
        return;
      }
      evento.stopPropagation();
      cable.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: evento.detail }));
    };
    suya.addEventListener('click', alTocar);
    return () => {
      suya.removeEventListener('click', alTocar);
    };
  }, [raiz]);
}
