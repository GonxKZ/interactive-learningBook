/**
 * Una solapa de papel con algo escrito debajo. Ocupa siempre lo mismo que lo que tapa, así que al levantarla no se
 * mueve nada de la página.
 */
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
  return (
    <div className="solapa" data-levantada={levantada ? '' : undefined}>
      <div className="solapa__debajo" role="status" inert={!levantada}>
        {hueco !== undefined && (
          <div className="solapa__hueco" aria-hidden="true">
            {hueco}
          </div>
        )}
        <div>{children}</div>
      </div>
      <button type="button" className="solapa__hoja" disabled={levantada || sellada} onClick={alLevantar}>
        <span>{rotulo}</span>
      </button>
    </div>
  );
}
