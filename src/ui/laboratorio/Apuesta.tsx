/** La pregunta que se hace antes de ver lo que ocurre, y su respuesta cuando ya se ha visto. */
import { useId } from 'react';
import type { Apuesta as LoApostado } from '#aplicacion/laboratorio/reproductor.ts';
import { Marcado } from '../texto/Marcado.tsx';
import { hastaElHorizonte, resultadoDeApuesta } from './textos.ts';

export interface RespuestaDeEscena {
  readonly opcion: number;
  readonly explicacion: string;
}

interface Props {
  readonly pregunta: string;
  readonly opciones: readonly string[];
  /** Pasos a los que se limita la pregunta, si no vale para toda la historia. */
  readonly limite: number | null;
  readonly apuesta: LoApostado;
  readonly respuesta: RespuestaDeEscena;
  /** Se enseña la respuesta: la historia ha llegado al final o el lector la ha pedido. */
  readonly abierta: boolean;
  readonly alApostar: (opcion: number | null) => void;
  readonly alAbrir: () => void;
}

export function Apuesta({
  pregunta,
  opciones,
  limite,
  apuesta,
  respuesta,
  abierta,
  alApostar,
  alAbrir,
}: Props) {
  const id = useId();
  const pendiente = apuesta === 'pendiente' || apuesta === 'no-hay';
  return (
    <div className="banco-apuesta" role="group" aria-labelledby={id}>
      <p className="banco-apuesta__pregunta" id={id}>
        <Marcado texto={pregunta} />
      </p>
      {limite !== null && <p className="banco-apuesta__limite">{hastaElHorizonte(limite)}</p>}
      <ul className="banco-apuesta__opciones">
        {opciones.map((opcion, lugar) => (
          <li key={opcion}>
            <button
              type="button"
              className="banco-boton banco-boton--opcion"
              aria-pressed={apuesta === lugar}
              aria-disabled={!pendiente}
              data-acierta={!pendiente && abierta && lugar === respuesta.opcion ? '' : undefined}
              onClick={() => {
                if (pendiente) alApostar(lugar);
              }}
            >
              <Marcado texto={opcion} />
            </button>
          </li>
        ))}
      </ul>
      {pendiente ? (
        <button
          type="button"
          className="banco-enlace"
          onClick={() => {
            alApostar(null);
          }}
        >
          Prefiero mirar sin apostar
        </button>
      ) : (
        <div role="status">
          {abierta ? (
            <p>
              <strong>
                <Marcado texto={resultadoDeApuesta(opciones, apuesta, respuesta.opcion)} />
              </strong>{' '}
              <Marcado texto={respuesta.explicacion} />
            </p>
          ) : (
            <p>
              Mira la historia hasta el final para comprobarlo, o{' '}
              <button type="button" className="banco-enlace" onClick={alAbrir}>
                lee ya la respuesta
              </button>
              .
            </p>
          )}
        </div>
      )}
    </div>
  );
}
