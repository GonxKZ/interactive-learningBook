/** La pregunta que se hace antes de ver lo que ocurre, y su respuesta cuando ya se ha visto. */
import { useId } from 'react';
import type { Apuesta as LoApostado } from '#aplicacion/laboratorio/reproductor.ts';
import { Casilla } from '../libro/papel/Casilla.tsx';
import { Solapa } from '../libro/papel/Solapa.tsx';
import { Marcado } from '../texto/Marcado.tsx';
import { Hueco } from './Hueco.tsx';
import { hastaElHorizonte, noEsEsa, resultadoDeApuesta } from './textos.ts';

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
  /** El lector ha cambiado los ajustes: lo que ve ya no es aquello por lo que se preguntaba. */
  readonly deOtraHistoria: boolean;
  readonly alApostar: (opcion: number | null) => void;
  readonly alAbrir: () => void;
}

function Resultado({ texto, explicacion }: { readonly texto: string; readonly explicacion: string }) {
  return (
    <p>
      <strong>
        <Marcado texto={texto} />
      </strong>{' '}
      <Marcado texto={explicacion} />
    </p>
  );
}

export function Apuesta({
  pregunta,
  opciones,
  limite,
  apuesta,
  respuesta,
  abierta,
  deOtraHistoria,
  alApostar,
  alAbrir,
}: Props) {
  const id = useId();
  const pendiente = apuesta === 'pendiente' || apuesta === 'no-hay';
  const { explicacion } = respuesta;
  const resultado = resultadoDeApuesta(opciones, pendiente ? 'pasada' : apuesta, respuesta.opcion);
  return (
    <div className="banco-apuesta" role="group" aria-labelledby={id}>
      <p className="banco-apuesta__pregunta" id={id}>
        <Marcado texto={pregunta} />
      </p>
      {limite !== null && <p className="banco-apuesta__limite">{hastaElHorizonte(limite)}</p>}
      <ul className="banco-apuesta__opciones">
        {opciones.map((opcion, lugar) => (
          <li key={opcion}>
            <Casilla
              marcada={apuesta === lugar}
              fija={!pendiente}
              acierta={abierta && lugar === respuesta.opcion}
              alMarcar={() => {
                alApostar(lugar);
              }}
            >
              <Marcado texto={opcion} />
            </Casilla>
          </li>
        ))}
      </ul>
      {deOtraHistoria && !pendiente ? (
        <p className="banco-apuesta__salida">Pregunta por la historia del libro.</p>
      ) : (
        <p className="banco-apuesta__salida" data-guardado={pendiente ? undefined : ''}>
          <button
            type="button"
            className="toque"
            onClick={() => {
              alApostar(null);
            }}
          >
            Prefiero mirar sin apostar
          </button>
        </p>
      )}
      <Solapa
        rotulo={
          pendiente ? 'La respuesta está debajo' : 'Mira la historia hasta el final o levanta la solapa'
        }
        sellada={pendiente}
        levantada={!pendiente && abierta}
        alLevantar={alAbrir}
      >
        <Hueco
          leido={resultado}
          moldes={<Resultado texto={noEsEsa(opciones, respuesta.opcion)} explicacion={explicacion} />}
        >
          <Resultado texto={resultado} explicacion={explicacion} />
        </Hueco>
      </Solapa>
    </div>
  );
}
