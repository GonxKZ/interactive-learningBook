/**
 * Una solapa de papel con algo escrito debajo. Ocupa siempre lo mismo que lo que tapa, así que al levantarla no se
 * mueve nada de la página.
 */
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface Props {
  /** Lo que lleva escrito por fuera. */
  readonly rotulo: string;
  readonly levantada: boolean;
  /** Todavía no se puede levantar. */
  readonly sellada?: boolean;
  readonly alLevantar: () => void;
  /** Lo más largo que puede haber debajo, si aún no se sabe qué habrá: le guarda el sitio. */
  readonly hueco?: ReactNode;
  readonly children: ReactNode;
}

export function Solapa({ rotulo, levantada, sellada = false, alLevantar, hueco, children }: Props) {
  const debajo = useRef<HTMLDivElement>(null);
  const tocada = useRef(false);

  // Al levantarla deja de ser un botón: quien la ha levantado sigue en lo que había debajo.
  useEffect(() => {
    if (levantada && tocada.current) debajo.current?.focus({ preventScroll: true });
    tocada.current = false;
  }, [levantada]);

  return (
    <div className="solapa" data-levantada={levantada ? '' : undefined}>
      <div className="solapa__debajo" role="status" tabIndex={-1} inert={!levantada} ref={debajo}>
        {hueco !== undefined && (
          <div className="solapa__hueco" aria-hidden="true">
            {hueco}
          </div>
        )}
        <div>{children}</div>
      </div>
      <button
        type="button"
        className="solapa__hoja"
        disabled={levantada || sellada}
        onClick={() => {
          tocada.current = true;
          alLevantar();
        }}
      >
        <span>{rotulo}</span>
      </button>
    </div>
  );
}
