/**
 * Señales de dos valores en el tiempo, un paso por columna. Donde una vale 1 su renglón va lleno, y donde vale 0 queda
 * la raya. Lo rayado son los pasos en los que no debería cambiar nada.
 */
import type { Medidas } from '../formas/comun.ts';
import { numerosDe } from '../formas/ejes.ts';
import { sinRaya } from './negada.ts';
import { tramosLlenos } from './tramos.ts';
import type { Tramo } from './tramos.ts';

export interface Ventana extends Tramo {
  /** Algo ha cambiado dentro. */
  readonly mal?: boolean;
}

export interface Senal {
  readonly nombre: string;
  /** Un valor por cada paso que ha pasado, y el de ahora. */
  readonly llena: readonly boolean[];
  readonly ventanas?: readonly Ventana[];
}

/** Lo que se escribe debajo de un paso. */
export interface Nota {
  readonly en: number;
  readonly texto: string;
  readonly mal?: boolean;
}

export function Cronograma({
  senales,
  columnas,
  notas,
  dice,
}: {
  readonly senales: readonly Senal[];
  /** Los pasos que dura la historia entera, con el del principio. */
  readonly columnas: number;
  readonly notas?: { readonly nombre: string; readonly cuales: readonly Nota[] };
  /** Lo que se le cuenta a quien no lo ve. */
  readonly dice: string;
}) {
  const andados = Math.max(1, ...senales.map(({ llena }) => llena.length));
  const total = Math.max(columnas, andados);
  const entre = ({ desde, hasta }: Tramo): Medidas => {
    const [principio, final] = [Math.max(0, desde), Math.min(total, hasta)];
    return { '--desde': principio / total, '--dura': Math.max(0, final - principio) / total };
  };
  const medidas: Medidas = { '--filas': senales.length + (notas === undefined ? 0 : 1) };
  return (
    <div className="cronograma" style={medidas} role="img" aria-label={dice}>
      {senales.map(({ nombre, llena, ventanas = [] }, fila) => (
        <span key={nombre} className="cronograma__senal" style={{ gridRow: fila + 1 }}>
          <span className="cronograma__nombre" data-negada={sinRaya(nombre).negada}>
            {sinRaya(nombre).letra}
          </span>
          <span className="cronograma__via">
            <i className="cronograma__andado" style={entre({ desde: 0, hasta: llena.length })} />
            {tramosLlenos(llena).map((tramo) => (
              <i key={tramo.desde} className="cronograma__lleno" style={entre(tramo)} />
            ))}
            {ventanas
              .filter(({ desde }) => desde < total)
              .map((ventana) => (
                <i
                  key={ventana.desde}
                  className="cronograma__ventana"
                  data-mal={ventana.mal === true ? '' : undefined}
                  style={entre(ventana)}
                />
              ))}
          </span>
        </span>
      ))}
      {notas !== undefined && (
        <span className="cronograma__senal" style={{ gridRow: senales.length + 1 }}>
          <span className="cronograma__nombre">{notas.nombre}</span>
          <span className="cronograma__notas">
            {notas.cuales.map(({ en, texto, mal = false }) => (
              <b key={en} data-mal={mal ? '' : undefined} style={entre({ desde: en, hasta: en })}>
                {texto}
              </b>
            ))}
          </span>
        </span>
      )}
      <span className="cronograma__ahora">
        <i style={entre({ desde: andados - 1, hasta: andados })} />
      </span>
      <span className="cronograma__nombre cronograma__del-eje">paso</span>
      <span className="cronograma__eje">
        {numerosDe({ desde: 0, hasta: total - 1 }, 4)
          .filter(Number.isInteger)
          .map((numero) => (
            <i key={numero} style={entre({ desde: numero + 0.5, hasta: numero + 0.5 })}>
              {numero}
            </i>
          ))}
      </span>
    </div>
  );
}
