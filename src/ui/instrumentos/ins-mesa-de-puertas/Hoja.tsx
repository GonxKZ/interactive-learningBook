/**
 * La hoja que sale de debajo de una pieza que se abre. Con sitio, sale al lado de la mesa y dos líneas la unen con su
 * pieza, como una lupa. En un teléfono ocupa el dibujo entero.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { Tocable } from './Hilos.tsx';
import type { Medidas } from './medidas.ts';

/** Al construir no hay página que medir, y React avisaría de que este efecto no hace nada. */
const useEfectoDeDibujo = typeof document === 'undefined' ? useEffect : useLayoutEffect;

export type Modo = 'lupa' | 'entera';

/** Desde aquí caben la mesa y la hoja abierta una al lado de la otra. */
const CABEN_LAS_DOS = 576;

interface Abierta {
  readonly ruta: string;
  readonly modo: Modo;
  /** Lo que medía el dibujo antes de abrirla: abierta, mide lo mismo, y la página no se mueve. */
  readonly alto: number;
}

interface Hojas {
  readonly raiz: RefObject<HTMLDivElement | null>;
  readonly abierta: Abierta | null;
  readonly levantar: (ruta: string) => void;
  readonly cerrar: () => void;
}

/** Qué hoja está levantada. `existe` dice si lo que se abrió sigue en el dibujo. */
export function useHojas(existe: (ruta: string) => boolean): Hojas {
  const [abierta, abrir] = useState<Abierta | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const enVigor = abierta !== null && existe(abierta.ruta) ? abierta : null;

  // Al girar el teléfono o cambiar el tamaño de la ventana, la hoja vuelve a medirse cerrada.
  useEffect(() => {
    const suya = raiz.current;
    if (suya === null) return undefined;
    let ancho = suya.clientWidth;
    const vigia = new ResizeObserver(() => {
      if (Math.abs(suya.clientWidth - ancho) > 1) abrir(null);
      ancho = suya.clientWidth;
    });
    vigia.observe(suya);
    return () => {
      vigia.disconnect();
    };
  }, []);

  return {
    raiz,
    abierta: enVigor,
    levantar: (ruta) => {
      const suya = raiz.current;
      if (suya === null) return;
      const modo = suya.clientWidth >= CABEN_LAS_DOS ? 'lupa' : 'entera';
      abrir({ ruta, modo, alto: enVigor?.alto ?? suya.offsetHeight });
    },
    cerrar: () => {
      abrir(null);
    },
  };
}

interface Props {
  readonly ruta: string;
  readonly modo: Modo;
  readonly nombre: string;
  readonly valor: string;
  readonly medidas: Medidas;
  readonly pieza: Tocable;
  readonly alCerrar: () => void;
  /** Una fila de palancas debajo del dibujo. */
  readonly pie?: ReactNode;
  readonly children: ReactNode;
}

export function Hoja({ ruta, modo, nombre, valor, medidas, pieza, alCerrar, pie, children }: Props) {
  return (
    <div className="puertas__encima" data-modo={modo} style={medidas}>
      <div className="puertas__abierta" data-ruta={ruta} data-con-pie={pie === undefined ? undefined : ''}>
        <div className="puertas__solapa">
          <button type="button" aria-label={`Cerrar ${nombre}`} onClick={alCerrar} />
          <span className="puertas__quien" {...pieza(ruta)}>
            <b>{nombre}</b> <span data-valor>{valor}</span>
          </span>
        </div>
        <div className="puertas__hoja banco__desliza">{children}</div>
        {pie !== undefined && <div className="puertas__pie">{pie}</div>}
      </div>
    </div>
  );
}

/** De la ruta más larga a la más corta: lo que está dentro de una caja cerrada se señala en la caja. */
const deDentroAFuera = (ruta: string): readonly string[] =>
  ruta.split('/').map((_, lugar, partes) => partes.slice(0, partes.length - lugar).join('/'));

/** Las dos líneas de la lupa, de las esquinas de la pieza a las de la hoja. */
export function Lineas({ ruta }: { readonly ruta: string }) {
  const lienzo = useRef<SVGSVGElement>(null);
  useEfectoDeDibujo(() => {
    const svg = lienzo.current;
    const raiz = svg?.parentElement;
    if (svg === null || raiz === null || raiz === undefined) return undefined;
    const trazar = (): void => {
      const mesa = raiz.querySelector('.puertas__mesa');
      const caja = deDentroAFuera(ruta)
        .map((una) => mesa?.querySelector(`[data-caja="${CSS.escape(una)}"] > .puertas__cartulina`) ?? null)
        .find((una) => una !== null);
      const hoja = raiz.querySelector<HTMLElement>('.puertas__abierta');
      const linea = svg.firstElementChild;
      if (caja === undefined || hoja === null || linea === null) return;
      const origen = raiz.getBoundingClientRect();
      const de = caja.getBoundingClientRect();
      // Lo que mide sin contar que está saliendo.
      const marco = hoja.offsetParent?.getBoundingClientRect() ?? origen;
      const [x, y] = [marco.x - origen.x + hoja.offsetLeft, marco.y - origen.y + hoja.offsetTop];
      const desde = de.right - origen.x;
      linea.setAttribute(
        'd',
        `M${desde} ${de.top - origen.y}L${x} ${y}M${desde} ${de.bottom - origen.y}L${x} ${y + hoja.offsetHeight}`,
      );
    };
    trazar();
    const vigia = new ResizeObserver(trazar);
    vigia.observe(raiz);
    return () => {
      vigia.disconnect();
    };
  }, [ruta]);
  return (
    <svg ref={lienzo} className="puertas__lineas" aria-hidden="true">
      <path />
    </svg>
  );
}
