/**
 * Escribir en la cinta con la mano: se coge una letra del cajetín y se deja caer en una casilla. La que se lleva es
 * la propia letra; al soltarla vuelve a su sitio y en la cinta queda escrita la suya. Si solo se toca, sin moverla,
 * se escribe donde está la cabeza.
 */
import { useRef } from 'react';
import type { PointerEvent } from 'react';
import type { mesaDeTuring } from '#dominio/instrumentos/ins-maquina-de-turing/instrumento.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeTuring>;

/** Lo que se puede mover el dedo sin que deje de ser un toque. */
const TEMBLOR = 6;

interface Gesto {
  readonly letra: string;
  readonly elemento: HTMLElement;
  readonly x: number;
  readonly y: number;
}

/** La casilla que hay debajo del dedo, o la que hay encima de él, que un dedo tapa lo que señala. */
function casillaEn(marco: HTMLElement, x: number, y: number): HTMLElement | null {
  const deLaCinta = [...marco.querySelectorAll<HTMLElement>('[data-casilla]')];
  const margen = 24;
  return (
    deLaCinta.find((casilla) => {
      const { left, right, top, bottom } = casilla.getBoundingClientRect();
      return x >= left && x < right && y >= top - margen && y < bottom + margen;
    }) ?? null
  );
}

export function useLetras(actuar: Props['actuar'], cabeza: number) {
  const gesto = useRef<Gesto | null>(null);

  const soltar = (marco: HTMLElement): Gesto | null => {
    const suyo = gesto.current;
    gesto.current = null;
    for (const casilla of marco.querySelectorAll('[data-destino]')) casilla.removeAttribute('data-destino');
    if (suyo !== null) {
      suyo.elemento.style.transform = '';
      suyo.elemento.removeAttribute('data-en-la-mano');
    }
    return suyo;
  };

  return {
    onPointerDown: (evento: PointerEvent<HTMLDivElement>) => {
      const elemento =
        evento.target instanceof Element ? evento.target.closest<HTMLElement>('[data-letra]') : null;
      const letra = elemento?.dataset['letra'];
      if (actuar === null || evento.button !== 0 || elemento === null || letra === undefined) return;
      // El libro pasa la página con el mismo gesto: este ya tiene dueño.
      evento.preventDefault();
      evento.currentTarget.setPointerCapture(evento.pointerId);
      elemento.setAttribute('data-en-la-mano', '');
      gesto.current = { letra, elemento, x: evento.clientX, y: evento.clientY };
    },
    onPointerMove: ({ currentTarget: marco, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
      const suyo = gesto.current;
      if (suyo === null) return;
      suyo.elemento.style.transform = `translate(${clientX - suyo.x}px, ${clientY - suyo.y}px)`;
      const debajo = casillaEn(marco, clientX, clientY);
      for (const casilla of marco.querySelectorAll('[data-casilla]')) {
        casilla.toggleAttribute('data-destino', casilla === debajo);
      }
    },
    onPointerUp: ({ currentTarget: marco, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
      const suyo = soltar(marco);
      if (suyo === null) return;
      const quieto = Math.hypot(clientX - suyo.x, clientY - suyo.y) < TEMBLOR;
      const casilla = quieto ? cabeza : casillaEn(marco, clientX, clientY)?.dataset['casilla'];
      if (casilla === undefined) return;
      actuar?.({ tipo: 'escribir', casilla: Number(casilla), simbolo: suyo.letra });
    },
    onPointerCancel: ({ currentTarget: marco }: PointerEvent<HTMLDivElement>) => {
      soltar(marco);
    },
  };
}
