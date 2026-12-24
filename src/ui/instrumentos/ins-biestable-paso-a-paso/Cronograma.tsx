/** Lo que ha valido cada señal, un paso por columna. Donde vale 1, el renglón va lleno, como los tubos del circuito. */
import { ventanasDelFlanco } from '#dominio/instrumentos/ins-biestable-paso-a-paso/lecturas.ts';
import type { Estado } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import type { Medidas } from '../formas/comun.ts';
import { numerosDe } from '../formas/ejes.ts';
import { senalesDe, tramosA1 } from './cronograma.ts';

const enLista = (nombres: readonly string[]): string =>
  `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

export function Cronograma({ estado, columnas }: { readonly estado: Estado; readonly columnas: number }) {
  const senales = senalesDe(estado);
  const pasos = [...estado.historia, estado.bits];
  const total = Math.max(columnas, pasos.length);
  const entre = (desde: number, hasta: number): Medidas => ({
    '--desde': Math.max(0, desde) / total,
    '--dura': (Math.min(total, hasta) - Math.max(0, desde)) / total,
  });
  const medidas: Medidas = { '--filas': senales.length };
  return (
    <div
      className="biestable__tiempo"
      style={medidas}
      role="img"
      aria-label={`Lo que han valido ${enLista(senales.map(({ nombre }) => nombre))} hasta el paso ${estado.paso}`}
    >
      {senales.map(({ punto, nombre }, fila) => (
        <span key={punto} className="biestable__senal" style={{ gridRow: fila + 1 }}>
          <span className="biestable__senal-nombre">{nombre}</span>
          <span className="biestable__via">
            <i className="biestable__andado" style={entre(0, pasos.length)} />
            {tramosA1(pasos.map((bits) => bits[punto])).map(({ desde, hasta }) => (
              <i key={desde} className="biestable__uno" style={entre(desde, hasta)} />
            ))}
            {punto === 'd' &&
              ventanasDelFlanco(estado).map(({ desde, hasta, cumplida }) => (
                <i
                  key={desde}
                  className="biestable__ventana"
                  data-mal={cumplida ? undefined : ''}
                  style={entre(desde, hasta)}
                />
              ))}
          </span>
        </span>
      ))}
      <span className="biestable__ahora">
        <i style={entre(estado.paso, estado.paso + 1)} />
      </span>
      <span className="biestable__senal-nombre biestable__del-eje">paso</span>
      <span className="biestable__eje">
        {numerosDe({ desde: 0, hasta: total - 1 }, 4)
          .filter(Number.isInteger)
          .map((numero) => (
            <i key={numero} style={entre(numero + 0.5, numero + 0.5)}>
              {numero}
            </i>
          ))}
      </span>
    </div>
  );
}
