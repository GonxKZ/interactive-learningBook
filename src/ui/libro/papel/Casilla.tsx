/** Una casilla impresa que se marca a lápiz. */
import type { ReactNode } from 'react';

interface Props {
  readonly marcada: boolean;
  readonly children: ReactNode;
  /** Ya no se puede cambiar, pero se sigue leyendo cuál se marcó. */
  readonly fija?: boolean;
  readonly acierta?: boolean;
  readonly alMarcar: () => void;
}

/** El aspa, de dos trazos y un poco torcida: la hace una mano. */
export function Aspa() {
  return (
    <svg className="casilla__cuadro" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="2.5" y="2.5" width="15" height="15" />
      <path pathLength="1" d="M4.2 3.4C7.6 7.9 12 12.6 17.4 17.8" />
      <path pathLength="1" d="M16.6 2.2C12.4 7.2 8.1 12 2.6 16.6" />
    </svg>
  );
}

export function Casilla({ marcada, children, fija = false, acierta = false, alMarcar }: Props) {
  return (
    <button
      type="button"
      className="casilla"
      aria-pressed={marcada}
      aria-disabled={fija}
      data-acierta={acierta ? '' : undefined}
      onClick={() => {
        if (!fija) alMarcar();
      }}
    >
      <Aspa />
      <span>{children}</span>
    </button>
  );
}
