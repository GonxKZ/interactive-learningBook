/**
 * La ficha en una pantalla estrecha: una hoja que sube desde abajo, se estira con el dedo y se cierra
 * tirando de ella hasta el borde. Nunca tapa la pieza de la que habla.
 */
import type { Caja } from '#dominio/anatomia/geometria.ts';
import { prefiereMenosMovimiento } from '../movimiento/movil.ts';
import { cajaDeElemento } from './camara-del-svg.ts';

/** Fracciones de la ventana entre las que se puede estirar. */
const ALTO_MINIMO = 0.2;
const ALTO_MAXIMO = 0.85;
/** Si se suelta por debajo de esta altura, se cierra. */
const ALTO_AL_QUE_SE_CIERRA = 0.15;
/** Píxeles entre la pieza y lo que la podría tapar. */
const AIRE = 8;

export function arrastrarHoja(figura: HTMLElement, alSoltar: (cerrar: boolean) => void): void {
  const asa = figura.querySelector<HTMLElement>('[data-asa]');
  asa?.addEventListener('pointerdown', (inicio) => {
    if (inicio.target instanceof Element && inicio.target.closest('button') !== null) return;
    asa.setPointerCapture(inicio.pointerId);
    const vigilancia = new AbortController();
    const { signal } = vigilancia;
    const altura = ({ clientY }: PointerEvent): number => 1 - clientY / innerHeight;
    asa.addEventListener(
      'pointermove',
      (evento) => {
        const alto = Math.min(ALTO_MAXIMO, Math.max(ALTO_MINIMO, altura(evento)));
        figura.style.setProperty('--alto-hoja', `${String(Math.round(alto * 100))}dvh`);
      },
      { signal },
    );
    const soltar = (evento: PointerEvent): void => {
      vigilancia.abort();
      alSoltar(evento.type === 'pointerup' && altura(evento) < ALTO_AL_QUE_SE_CIERRA);
    };
    asa.addEventListener('pointerup', soltar, { signal });
    asa.addEventListener('pointercancel', soltar, { signal });
  });
}

/** Lo que ahora está puesto encima de la página: la hoja de la ficha o el paso de un recorrido. */
export function tapasDe(figura: HTMLElement): readonly Caja[] {
  return [...figura.querySelectorAll<HTMLElement>('.lamina__leyenda, .lamina__paso')]
    .filter((una) => !una.hidden && getComputedStyle(una).position === 'fixed')
    .map(cajaDeElemento);
}

/**
 * Desplaza la página lo justo para que la pieza se vea entre el borde de arriba y `limite`. Si no cabe,
 * se ve su comienzo, que es donde está su nombre.
 */
export function asomar(pieza: Caja, limite: number): void {
  const sobra = pieza.y + pieza.alto + AIRE - limite;
  const falta = pieza.y - AIRE;
  const top = falta < 0 ? falta : Math.min(Math.max(0, sobra), falta);
  if (Math.abs(top) >= 1) scrollBy({ top, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
}
