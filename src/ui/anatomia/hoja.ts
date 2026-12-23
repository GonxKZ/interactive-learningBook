/**
 * La ficha en una pantalla estrecha: una hoja que sube desde abajo, se estira con el dedo y se cierra
 * tirando de ella hasta el borde. Nunca tapa la pieza de la que habla.
 */
import type { Caja } from '#dominio/anatomia/geometria.ts';
import { cajaDeElemento } from './caja-de-elemento.ts';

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

/** Lo que se puede poner encima del dibujo, y cómo está colocado cuando lo está. */
const TAPAS = [
  ['.lamina__leyenda', 'fixed'],
  ['.lamina__paso', 'sticky'],
] as const;

/** Lo que ahora está puesto encima del dibujo: la hoja de la ficha o el paso de un recorrido. */
export function tapasDe(figura: HTMLElement): readonly Caja[] {
  return TAPAS.flatMap(([selector, posicion]) => {
    const una = figura.querySelector<HTMLElement>(selector);
    return una === null || una.hidden || getComputedStyle(una).position !== posicion
      ? []
      : [cajaDeElemento(una)];
  });
}

/** Hasta dónde se ve la página. Lo que tapa el dibujo está siempre pegado al borde de abajo. */
const finDeLaVista = (figura: HTMLElement): number =>
  innerHeight - Math.max(0, ...tapasDe(figura).map(({ alto }) => alto));

/**
 * Cuánto hay que correr algo que va de `de` a `a` para que quede entre `desde` y `hasta`. Lo justo, y si no cabe se
 * ve su comienzo, que es donde está su nombre.
 */
function loQueFalta(de: number, a: number, desde: number, hasta: number): number {
  const falta = de - AIRE - desde;
  return falta < 0 ? falta : Math.min(Math.max(0, a + AIRE - hasta), falta);
}

const comoSeMueve = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/** Desplaza la página para que la pieza se vea entera de arriba abajo, sin nada encima. */
export function asomar(pieza: Caja, figura: HTMLElement): void {
  const top = loQueFalta(pieza.y, pieza.y + pieza.alto, 0, finDeLaVista(figura));
  if (Math.abs(top) >= 1) scrollBy({ top, behavior: comoSeMueve() });
}

/** Desliza el dibujo dentro de su marco para que la pieza se vea entera de lado a lado. */
export function deslizar(pieza: Caja, sitio: HTMLElement): void {
  const desde = cajaDeElemento(sitio).x + sitio.clientLeft;
  const falta = loQueFalta(pieza.x, pieza.x + pieza.ancho, desde, desde + sitio.clientWidth);
  // También si no falta nada: así se queda donde está, aunque el dibujo viniera deslizándose hacia otro sitio.
  sitio.scrollTo({ left: sitio.scrollLeft + falta, behavior: comoSeMueve() });
}
