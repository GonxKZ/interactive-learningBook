/**
 * Lo que se lee debajo del programa: los cambios que se proponen, en una frase que se toca, y lo que ha pasado con el
 * último. Si el programa tiene un error, en su lugar se explica el error.
 */
import type { Dispatch, ReactElement } from 'react';
import type { ErrorDeL } from '#dominio/lenguaje-l/errores.ts';
import { EXPLICACION_DE_FALLO, type FalloSituado } from '#dominio/lenguaje-l/fallos.ts';
import { decirPosicion } from '#dominio/lenguaje-l/posicion.ts';
import type { Variacion } from '#dominio/lenguaje-l/taller/programas.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import { variacionPuesta, type AccionDeTaller, type EstadoDeTaller } from './estado.ts';
import type { Observacion } from './simulacion.ts';
import { enUnaLinea } from './textos.ts';

interface PropsDeComentario {
  readonly id: string;
  readonly estado: EstadoDeTaller;
  readonly observacion: Observacion;
  readonly hacer: Dispatch<AccionDeTaller>;
}

export function Comentario({ id, estado, observacion, hacer }: PropsDeComentario): ReactElement {
  const { deCasa, analisis } = estado;
  const puesta = variacionPuesta(estado);
  const fallo = loQueSeHaParado(observacion);
  const [error] = analisis.errores;
  // Con lo que escribe el lector no se proponen cambios: el sitio es para explicarle lo que ha salido mal.
  const esSuyo = analisis.texto !== deCasa.fuente && puesta === null;
  if (error !== undefined || (esSuyo && fallo !== null)) {
    return (
      <div className="tl-dice" aria-live="polite">
        <p id={id}>
          {error === undefined ? fallo : <ErrorExplicado error={error} hacer={hacer} />}{' '}
          <ComoEstaba hacer={hacer} />
        </p>
        {error !== undefined && (
          <p className="tl-que-ha-pasado">
            {analisis.errores.length > 1 && `Hay ${analisis.errores.length} errores. `}
            Mientras, la caja sigue con el programa anterior.
          </p>
        )}
      </div>
    );
  }
  const nadaQueContar = puesta === null && fallo === null && !esSuyo;
  return (
    <div className="tl-dice">
      <p className="tl-propone">
        <Propuestas estado={estado} puesta={puesta} hacer={hacer} />
        {analisis.texto !== deCasa.fuente && (
          <>
            {' '}
            <ComoEstaba hacer={hacer} />
          </>
        )}
      </p>
      <p id={id} className={nadaQueContar ? 'tl-como-se-usa' : 'tl-que-ha-pasado'} aria-live="polite">
        {puesta !== null ? (
          <Marcado texto={puesta.queHaPasado} />
        ) : (
          (fallo ?? (esSuyo ? <LoTuyo observacion={observacion} /> : COMO_SE_USA))
        )}
      </p>
    </div>
  );
}

const COMO_SE_USA =
  'El cambio se escribe solo. También puedes escribir tú encima del programa, o tocar un trozo para ver lo que da en cada etapa.';

function LoTuyo({ observacion: { principal } }: Pick<PropsDeComentario, 'observacion'>): ReactElement {
  if (principal.salida.length > 0)
    return (
      <>
        El programa ha escrito <code>{enUnaLinea(principal.salida.join(' · '), 100)}</code>.
      </>
    );
  return (
    <>
      Ese es ya el programa que mueve las partículas, y en cada etapa se ve si ha cambiado lo que da el trozo
      elegido.
    </>
  );
}

const EN_FRASE = new Intl.ListFormat('es', { type: 'disjunction' });

/** «Prueba con una suma o decimales»: se toca uno y se escribe solo en el programa. */
function Propuestas({
  estado: { deCasa },
  puesta,
  hacer,
}: Pick<PropsDeComentario, 'estado' | 'hacer'> & { readonly puesta: Variacion | null }): ReactElement {
  const porRotulo = new Map(deCasa.variaciones.map((una) => [una.rotulo, una]));
  return (
    <>
      Prueba con{' '}
      {EN_FRASE.formatToParts(porRotulo.keys()).map(({ value }, lugar) => {
        const variacion = porRotulo.get(value);
        return variacion === undefined ? (
          value
        ) : (
          <button
            key={lugar}
            type="button"
            className="tl-toca"
            aria-pressed={puesta?.id === variacion.id}
            onClick={() => {
              // Las partículas echan a andar, que es donde se ve el cambio. Quien ha pedido que nada se mueva lo ve en el
              // grabado.
              const seMueve = !matchMedia('(prefers-reduced-motion: reduce)').matches;
              hacer({ tipo: 'variar', variacion, seMueve });
            }}
          >
            {value}
          </button>
        );
      })}
      .
    </>
  );
}

function ComoEstaba({ hacer }: Pick<PropsDeComentario, 'hacer'>): ReactElement {
  return (
    <>
      <button
        type="button"
        className="tl-toca"
        onClick={() => {
          hacer({ tipo: 'como-estaba' });
        }}
      >
        Déjalo como estaba
      </button>
      .
    </>
  );
}

function ErrorExplicado({
  error: { tramo, mensaje, motivo, arreglo, sugerencia },
  error,
  hacer,
}: Pick<PropsDeComentario, 'hacer'> & { readonly error: ErrorDeL }): ReactElement {
  return (
    <>
      <Donde sitio={tramo.inicio} />{' '}
      <strong>
        <Marcado texto={mensaje} />
      </strong>{' '}
      <Marcado texto={motivo} />{' '}
      {arreglo === null ? (
        <Marcado texto={sugerencia} />
      ) : (
        <>
          <button
            type="button"
            className="tl-toca"
            onClick={() => {
              hacer({ tipo: 'arreglar', error });
            }}
          >
            <Marcado texto={arreglo.rotulo} />
          </button>
          .
        </>
      )}
    </>
  );
}

/** Por qué se ha detenido el programa o parte de las partículas. Si todo va bien, nada. */
function loQueSeHaParado({ fallos: [parada], principal: { fallo } }: Observacion): ReactElement | null {
  if (fallo !== null) return <FalloExplicado que="El programa se ha detenido." fallo={fallo} />;
  if (parada === undefined) return null;
  const que =
    parada.cuantas === 1
      ? `La partícula ${parada.primero.id} se ha quedado quieta.`
      : `${numeroEscrito(parada.cuantas)} partículas se han quedado quietas.`;
  return <FalloExplicado que={que} fallo={parada.primero.fallo} />;
}

function FalloExplicado({
  que,
  fallo: { clase, sitio },
}: {
  readonly que: string;
  readonly fallo: FalloSituado;
}): ReactElement {
  const { mensaje, motivo } = EXPLICACION_DE_FALLO[clase];
  return (
    <>
      <Donde sitio={sitio} /> <strong>{que}</strong> <Marcado texto={mensaje} /> <Marcado texto={motivo} />
    </>
  );
}

function Donde({ sitio }: { readonly sitio: Parameters<typeof decirPosicion>[0] }): ReactElement {
  const donde = decirPosicion(sitio);
  return (
    <span className="tl-donde">
      {donde.charAt(0).toUpperCase()}
      {donde.slice(1)}.
    </span>
  );
}
