/** El número de lo que se ve y las dos esquinas para pasar a lo anterior y a lo siguiente. */
import type { ReactElement } from 'react';

interface PropsDeFolio {
  /** Lo que se pasa, como lo dice quien no ve la página: «Renglones», «Líneas». */
  readonly que: string;
  /** El primero que se ve y el último, contando desde 1. */
  readonly primero: number;
  readonly ultimo: number;
  readonly total: number;
  readonly pasar: (hacia: 1 | -1) => void;
}

/** Si cabe todo no se ve, pero guarda su sitio: así la página no se mueve al cambiar de programa. */
export function Folio({ que, primero, ultimo, total, pasar }: PropsDeFolio): ReactElement {
  const seCorta = primero > 1 || ultimo < total;
  return (
    <div className="tl-folio" data-cabe={!seCorta}>
      <button
        type="button"
        className="tl-pasa"
        disabled={primero <= 1}
        onClick={() => {
          pasar(-1);
        }}
      >
        <span className="tl-oculto">{que} anteriores</span>
      </button>
      <span>
        {primero}–{ultimo} de {total}
      </span>
      <button
        type="button"
        className="tl-pasa tl-pasa--sigue"
        disabled={ultimo >= total}
        onClick={() => {
          pasar(1);
        }}
      >
        <span className="tl-oculto">{que} siguientes</span>
      </button>
    </div>
  );
}
