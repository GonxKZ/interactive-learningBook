/**
 * Las tijeras: una sola palanca a lo largo de la cola. Donde se suelta, ahí se va la luz. Con el dedo, con el ratón o
 * con las flechas.
 */
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { corteMasCercano } from './geometria.ts';

interface Props {
  /** Las que hay escritas: el corte está justo detrás. */
  readonly escritas: number;
  readonly total: number;
  /** El corte, dicho con palabras. */
  readonly donde: string;
  /** `null` si ahora no se puede cortar. */
  readonly cortar: ((lugar: number) => void) | null;
  /** Las rayas por las que se puede cortar, cada una con su `data-corte`, y las tijeras. */
  readonly children: ReactNode;
}

/** El corte que queda a la altura del dedo. */
function corteEn({ currentTarget: palanca, clientY }: PointerEvent<HTMLElement>): number {
  const rayas = palanca.querySelectorAll('[data-corte]');
  return corteMasCercano(
    [...rayas].map((raya) => {
      const { top, bottom } = raya.getBoundingClientRect();
      return (top + bottom) / 2;
    }),
    clientY,
  );
}

export function Corte({ escritas, total, donde, cortar, children }: Props) {
  const alTeclear = (evento: KeyboardEvent<HTMLElement>): void => {
    const lugares: Readonly<Record<string, number>> = {
      ArrowUp: escritas - 1,
      ArrowLeft: escritas - 1,
      ArrowDown: escritas + 1,
      ArrowRight: escritas + 1,
      Home: 0,
      End: total,
      Enter: escritas,
      ' ': escritas,
    };
    const lugar = lugares[evento.key];
    if (lugar === undefined || cortar === null || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    evento.preventDefault();
    evento.stopPropagation();
    if (lugar >= 0 && lugar <= total) cortar(lugar);
  };
  return (
    <div
      className="luz__corte"
      role="slider"
      tabIndex={0}
      aria-label="Dónde se corta la luz"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={escritas}
      aria-valuetext={donde}
      aria-disabled={cortar === null}
      onKeyDown={alTeclear}
      onPointerDown={(evento) => {
        if (cortar === null || evento.button !== 0) return;
        // El libro pasa la página con el mismo gesto: este ya tiene dueño.
        evento.preventDefault();
        evento.stopPropagation();
        evento.currentTarget.focus({ preventScroll: true });
        evento.currentTarget.setPointerCapture(evento.pointerId);
        cortar(corteEn(evento));
      }}
      onPointerMove={(evento) => {
        if (cortar === null || !evento.currentTarget.hasPointerCapture(evento.pointerId)) return;
        const lugar = corteEn(evento);
        if (lugar !== escritas) cortar(lugar);
      }}
      onClick={(evento) => {
        // Aquí no hay ninguna nota que abrir.
        evento.preventDefault();
      }}
    >
      {children}
    </div>
  );
}
