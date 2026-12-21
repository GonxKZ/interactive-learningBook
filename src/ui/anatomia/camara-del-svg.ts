/**
 * La cámara de un dibujo en SVG: se acerca a una pieza con un resorte y esconde los nombres que no se
 * leerían a cada distancia.
 *
 * En una pantalla estrecha acercarse no basta, porque las partes de una pieza ancha seguirían sin
 * leerse. Entonces el dibujo se ensancha y se desliza de lado dentro de su sitio.
 */
import type { IndiceDeAnatomia } from '#dominio/anatomia/anatomia.ts';
import { DIBUJO_ENTERO, encuadrar, LETRA_MINIMA } from '#dominio/anatomia/camara.ts';
import { ampliar, contiene } from '#dominio/anatomia/geometria.ts';
import type { Caja } from '#dominio/anatomia/geometria.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { Movil, prefiereMenosMovimiento } from '../movimiento/movil.ts';

/** Píxeles que se dejan a la izquierda de una pieza abierta más ancha que la pantalla. */
const AIRE_AL_DESLIZAR = 8;

export interface CamaraDelSvg {
  readonly mirar: (vista: IdPieza | null, como: 'viajando' | 'de-golpe') => Promise<void>;
  /** Píxeles de la ventana por cada unidad del lienzo, ahora mismo. */
  readonly pixelesPorUnidad: () => number;
  readonly retirar: () => void;
}

export const cajaDeElemento = (elemento: Element): Caja => {
  const { x, y, width, height } = elemento.getBoundingClientRect();
  return { x, y, ancho: width, alto: height };
};

/** La caja que la estampa escribió en la pieza, en unidades del lienzo. */
function cajaEnElLienzo(elemento: Element | null): Caja | null {
  const [x = NaN, y = NaN, ancho = NaN, alto = NaN] = (elemento?.getAttribute('data-caja') ?? '')
    .split(' ')
    .map(Number);
  return [x, y, ancho, alto].every(Number.isFinite) ? { x, y, ancho, alto } : null;
}

export function crearCamara(
  svg: SVGSVGElement,
  grupo: SVGGElement,
  sitio: HTMLElement,
  indice: IndiceDeAnatomia,
  alCambiarDeTamano: () => void,
): CamaraDelSvg {
  const movil = new Movil(grupo);
  const lienzo = { ancho: Number(svg.dataset['ancho']), alto: Number(svg.dataset['alto']) };
  let vista: IdPieza | null = null;
  let turno = 0;

  const elementoDe = (id: IdPieza): Element | null => svg.querySelector(`[data-pieza="${CSS.escape(id)}"]`);
  const anchoDelSvg = (): number => svg.getBoundingClientRect().width;
  const zoom = (escala: number): void => {
    svg.style.setProperty('--zoom', String(escala));
  };

  /**
   * Esconde los nombres que con este acercamiento medirían menos de `LETRA_MINIMA`. Con la cámara quieta,
   * también los de fuera de la pieza abierta que el borde del dibujo corta por la mitad.
   */
  const esconderLoQueNoSeLee = (escala: number, quieta: boolean): void => {
    const porUnidad = (anchoDelSvg() / lienzo.ancho) * escala;
    const abierta = vista === null ? null : elementoDe(vista);
    const marco = ampliar(cajaDeElemento(svg), 0.5);
    for (const rotulo of svg.querySelectorAll('[data-cuerpo]')) {
      const pequeno = Number(rotulo.getAttribute('data-cuerpo')) * porUnidad < LETRA_MINIMA - 0.005;
      const cortado =
        quieta &&
        abierta !== null &&
        !abierta.contains(rotulo) &&
        rotulo.closest('.vinculo') === null &&
        !contiene(marco, cajaDeElemento(rotulo));
      rotulo.toggleAttribute('data-ilegible', pequeno || cortado);
    }
  };

  /** Anchura a la que se leen, a esa escala, los nombres de la vista y los verbos de sus vínculos. */
  const anchoParaLeer = (escala: number): number => {
    const nombres = indice.partes(vista).map(({ id }) => `.rotulo--nombre[data-para="${CSS.escape(id)}"]`);
    const verbos = `.vinculo[data-vista="${CSS.escape(vista ?? '')}"] .rotulo`;
    const cuerpos = [...svg.querySelectorAll([...nombres, verbos].join())]
      .map((rotulo) => Number(rotulo.getAttribute('data-cuerpo')))
      .filter((cuerpo) => cuerpo > 0);
    return cuerpos.length === 0
      ? 0
      : Math.ceil((LETRA_MINIMA * lienzo.ancho) / (Math.min(...cuerpos) * escala));
  };

  /**
   * Cambia la anchura del dibujo sin que se note: la cámara lo compensa al instante y luego viaja hasta
   * su sitio. Si la pieza cabe, se centra; si no, se ve su comienzo, que es donde está su nombre.
   */
  const ensanchar = (escala: number, anchoDeLaPieza: number, como: 'viajando' | 'de-golpe'): void => {
    const antes = anchoDelSvg();
    const desplazado = sitio.scrollLeft;
    sitio.style.setProperty('--ancho-minimo', `${String(anchoParaLeer(escala))}px`);
    const despues = anchoDelSvg();
    if (antes > 0 && despues > 0 && Math.abs(despues - antes) > 0.5) {
      const factor = antes / despues;
      const { x, y, escala: actual } = movil.postura;
      movil.fijar({
        x: x * factor + (lienzo.ancho / despues) * (sitio.scrollLeft - desplazado),
        y: y * factor,
        escala: actual * factor,
      });
      zoom(actual * factor);
    }
    const pieza = (despues / lienzo.ancho) * escala * anchoDeLaPieza;
    const visible = sitio.clientWidth;
    const izquierda =
      pieza + 2 * AIRE_AL_DESLIZAR <= visible
        ? (despues - visible) / 2
        : (despues - pieza) / 2 - AIRE_AL_DESLIZAR;
    sitio.scrollTo({
      left: vista === null ? 0 : Math.max(0, izquierda),
      behavior: como === 'de-golpe' || prefiereMenosMovimiento() ? 'auto' : 'smooth',
    });
  };

  const observador = new ResizeObserver(() => {
    esconderLoQueNoSeLee(movil.postura.escala, true);
    alCambiarDeTamano();
  });
  observador.observe(sitio);

  return {
    pixelesPorUnidad: () => (anchoDelSvg() / lienzo.ancho) * movil.postura.escala,
    mirar: async (destino, como) => {
      vista = destino;
      const caja = destino === null ? null : cajaEnElLienzo(elementoDe(destino));
      const encuadre = caja === null ? DIBUJO_ENTERO : encuadrar(caja, lienzo);
      const { escala } = encuadre;
      const mio = ++turno;
      ensanchar(escala, caja?.ancho ?? lienzo.ancho, como);
      if (como === 'de-golpe') movil.fijar(encuadre);
      else {
        esconderLoQueNoSeLee(Math.min(movil.postura.escala, escala), false);
        const seguir = (): void => {
          if (mio !== turno) return;
          zoom(movil.postura.escala);
          requestAnimationFrame(seguir);
        };
        requestAnimationFrame(seguir);
        await movil.hacia(encuadre);
        if (mio !== turno) return;
        turno += 1;
      }
      zoom(escala);
      esconderLoQueNoSeLee(escala, true);
    },
    retirar: () => {
      turno += 1;
      observador.disconnect();
      movil.fijar(DIBUJO_ENTERO);
      zoom(1);
      sitio.style.removeProperty('--ancho-minimo');
    },
  };
}
