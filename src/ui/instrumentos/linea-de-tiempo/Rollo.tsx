/** El papel del tiempo: corre hacia la izquierda según se escribe en él, y se puede llevar atrás con el dedo. */
import { useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { numerosDelEje } from './tiempo.ts';
import type { Trecho } from './tiempo.ts';

/** Estilos con variables, que es como el dibujo le dice a su hoja dónde va cada cosa. */
export type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

export const enElTiempo = ({ desde, hasta }: Trecho): Medidas => ({
  '--desde': desde,
  '--dura': hasta - desde,
});
export const enElInstante = (cuando: number): Medidas => enElTiempo({ desde: cuando, hasta: cuando });

export const Eje = ({ hasta, salto }: { readonly hasta: number; readonly salto: number }) => (
  <span className="tiempo-eje" aria-hidden>
    {numerosDelEje(hasta, salto).map((numero) => (
      <i key={numero} style={enElInstante(numero)}>
        <span>{numero}</span>
      </i>
    ))}
  </span>
);

/** A qué altura de la página se queda la línea del ahora cuando el papel corre. */
const PARTE_LEIDA = 0.8;

/**
 * El papel en el que se escribe el tiempo. Si no cabe, corre hacia la izquierda para que se vea siempre lo último; en
 * cuanto se para, se puede llevar atrás con el dedo.
 */
export function Rollo({ ancho, children }: { readonly ancho: number; readonly children: ReactNode }) {
  const rollo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const suyo = rollo.current;
    const dibujo = suyo?.closest('.banco__dibujo') ?? null;
    if (suyo === null || dibujo === null) return undefined;
    const seguir = (): void => {
      const ahora = suyo.querySelector<HTMLElement>('.tiempo-ahora')?.offsetLeft ?? 0;
      suyo.scrollLeft = ahora - suyo.clientWidth * PARTE_LEIDA;
    };
    // El banco escribe en el dibujo por dónde va el paso, y eso es lo que mueve la línea del ahora.
    const vigia = new MutationObserver(seguir);
    vigia.observe(dibujo, { attributes: true, attributeFilter: ['style'] });
    seguir();
    return () => {
      vigia.disconnect();
    };
  }, []);
  const medidas: Medidas = { '--ancho': ancho };
  return (
    <div className="tiempo-rollo banco__desliza" ref={rollo}>
      <div className="tiempo-papel" style={medidas}>
        {children}
      </div>
    </div>
  );
}
