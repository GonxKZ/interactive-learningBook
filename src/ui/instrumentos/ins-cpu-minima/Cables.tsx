/** Los cables de la placa. Vacíos siempre están; llenos, solo los que van a usarse cuando suba el reloj. */
import type { AtributosDeRelacion } from '../../laboratorio/vista.ts';
import { PIEZAS_DEL_TRAMO } from './caminos.ts';
import type { Uso } from './caminos.ts';
import { camino, REDES, trazar } from './placa.ts';
import type { Tramo } from './placa.ts';

interface Props {
  /** Los que se han usado en el paso que se está viendo. */
  readonly antes: Uso;
  readonly ahora: Uso;
  readonly relacion: (desde: string, hacia: string) => AtributosDeRelacion;
}

export function Cables({ antes, ahora, relacion }: Props) {
  /** Un dato viaja por el cable que se ha usado, y ese va a la celda de entonces. */
  const celdaDe = (tramo: Tramo): number | null => (antes.tramos.has(tramo) ? antes : ahora).celda;
  return (
    <g className="cpu__cables">
      {REDES.map(({ fijo, tramos }) => (
        <g key={tramos[0]}>
          <path className="cpu__halo" d={fijo} />
          <path className="cpu__tubo" d={fijo} />
          <path className="cpu__hueco" d={fijo} />
          {tramos.map((tramo) => (
            <g key={tramo}>
              {[['antes', antes] as const, ['ahora', ahora] as const].map(
                ([cuando, { celda, tramos: usados }]) =>
                  usados.has(tramo) && (
                    <g key={cuando} className="cpu__lleno" data-cuando={cuando}>
                      <path className="cpu__tubo" d={trazar(camino(tramo, celda))} />
                      <path className="cpu__dentro" d={trazar(camino(tramo, celda))} />
                    </g>
                  ),
              )}
              {PIEZAS_DEL_TRAMO[tramo] !== null && (
                <path
                  className="cpu__toque"
                  d={trazar(camino(tramo, celdaDe(tramo)))}
                  {...relacion(...PIEZAS_DEL_TRAMO[tramo])}
                />
              )}
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}
