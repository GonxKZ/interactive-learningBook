/**
 * Adelantar una escritura con la mano: se coge su papeleta de la cola y se suelta encima de la placa. Un toque sin
 * moverla abre su nota, como en cualquier otra pieza.
 */
import { useRef } from 'react';
import type { MouseEvent, PointerEvent } from 'react';
import { escriturasDe } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type { IdEscritura } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type { Accion } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/historia.ts';

/** Lo que se puede mover el dedo sin que deje de ser un toque. */
const TEMBLOR = 6;

const TODAS: readonly IdEscritura[] = escriturasDe({
  metodo: 'diario-completo',
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
  conSuma: false,
}).map(({ id }) => id);

interface Gesto {
  readonly escritura: IdEscritura;
  readonly elemento: HTMLElement;
  readonly x: number;
  readonly y: number;
}

function estaEncima(marco: HTMLElement, x: number, y: number): boolean {
  const placa = marco.querySelector('.luz__placa')?.getBoundingClientRect();
  return placa !== undefined && x >= placa.left && x < placa.right && y >= placa.top && y < placa.bottom;
}

export function usePapeletas(actuar: ((accion: Accion) => void) | null) {
  const gesto = useRef<Gesto | null>(null);
  /** El toque que viene detrás de soltarla no abre su nota. */
  const llevada = useRef(false);

  const soltar = (marco: HTMLElement): Gesto | null => {
    const suyo = gesto.current;
    gesto.current = null;
    marco.querySelector('.luz__placa')?.removeAttribute('data-destino');
    if (suyo !== null) {
      suyo.elemento.style.transform = '';
      suyo.elemento.removeAttribute('data-en-la-mano');
    }
    return suyo;
  };

  return {
    onPointerDown: (evento: PointerEvent<HTMLDivElement>) => {
      llevada.current = false;
      const elemento =
        evento.target instanceof Element ? evento.target.closest<HTMLElement>('[data-escritura]') : null;
      const escritura = TODAS.find((id) => id === elemento?.dataset['escritura']);
      if (actuar === null || evento.button !== 0 || elemento === null || escritura === undefined) return;
      // El libro pasa la página con el mismo gesto: este ya tiene dueño.
      evento.preventDefault();
      gesto.current = { escritura, elemento, x: evento.clientX, y: evento.clientY };
    },
    onPointerMove: (evento: PointerEvent<HTMLDivElement>) => {
      const suyo = gesto.current;
      if (suyo === null) return;
      const [x, y] = [evento.clientX - suyo.x, evento.clientY - suyo.y];
      if (!llevada.current) {
        if (Math.hypot(x, y) < TEMBLOR) return;
        llevada.current = true;
        evento.currentTarget.setPointerCapture(evento.pointerId);
        suyo.elemento.setAttribute('data-en-la-mano', '');
      }
      suyo.elemento.style.transform = `translate(${x}px, ${y}px)`;
      evento.currentTarget
        .querySelector('.luz__placa')
        ?.toggleAttribute('data-destino', estaEncima(evento.currentTarget, evento.clientX, evento.clientY));
    },
    onPointerUp: ({ currentTarget: marco, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
      const suyo = soltar(marco);
      if (suyo === null || !llevada.current || !estaEncima(marco, clientX, clientY)) return;
      actuar?.({ tipo: 'llega', escritura: suyo.escritura });
    },
    onPointerCancel: ({ currentTarget: marco }: PointerEvent<HTMLDivElement>) => {
      soltar(marco);
    },
    onClickCapture: (evento: MouseEvent<HTMLDivElement>) => {
      if (!llevada.current) return;
      llevada.current = false;
      evento.preventDefault();
    },
  };
}
