/**
 * El taller de L: un programa que se puede cambiar, las partículas que mueve y lo que ha dado cada trozo suyo en
 * todas las etapas. Son dos páginas enfrentadas del libro; en un teléfono, una detrás de otra.
 */
import { useCallback, useId, useReducer, useState, type Dispatch, type ReactElement } from 'react';
import { HOJAS, type NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { PROGRAMAS_DEL_TALLER, type ProgramaDelTaller } from '#dominio/lenguaje-l/taller/programas.ts';
import { decirPosicion } from '#dominio/lenguaje-l/posicion.ts';
import { EXPLICACION_DE_FALLO, type FalloSituado } from '#dominio/lenguaje-l/fallos.ts';
import { numeroEscrito } from '#dominio/lenguaje-l/numeros.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import { Caja } from './Caja.tsx';
import { Listado } from './Listado.tsx';
import { Recorrido } from './Recorrido.tsx';
import { empezar, reducir, type AccionDeTaller, type EstadoDeTaller } from './estado.ts';
import { repartirParticulas } from './reparto.ts';
import { simular, type Observacion } from './simulacion.ts';

export interface PropsDeTaller {
  readonly programa: string;
  /** Las etapas que se enseñan. Un capítulo puede pedir solo las suyas. */
  readonly hojas?: readonly NombreDeHoja[];
  /** Si se pueden poner los demás programas. */
  readonly conProgramas?: boolean;
}

export function programaDelTaller(id: string): ProgramaDelTaller {
  const programa = PROGRAMAS_DEL_TALLER.find((uno) => uno.id === id);
  if (programa === undefined) throw new RangeError(`El taller no tiene ningún programa «${id}»`);
  return programa;
}

export function TallerDeL({ programa, hojas = HOJAS, conProgramas = true }: PropsDeTaller): ReactElement {
  const [estado, hacer] = useReducer(reducir, programa, (id) => {
    const { fuente, elegido } = programaDelTaller(id);
    return empezar(fuente, elegido);
  });
  // La primera se calcula también al construir: así la página impresa ya lleva sus valores.
  const [observacion, setObservacion] = useState<Observacion>(() =>
    simular(estado.programa.comprobado, repartirParticulas(estado.cuantas)).observar(estado.siguiendo),
  );
  const alObservar = useCallback((nueva: Observacion) => {
    setObservacion(nueva);
  }, []);
  const idDeErrores = useId();
  return (
    <div className="tl">
      <div className="tl-pagina">
        {conProgramas && <Lenguetas estado={estado} hacer={hacer} />}
        <Listado estado={estado} observacion={observacion} hacer={hacer} idDeErrores={idDeErrores} />
        <Caja estado={estado} observacion={observacion} hacer={hacer} alObservar={alObservar}>
          <Avisos id={idDeErrores} estado={estado} observacion={observacion} hacer={hacer} />
        </Caja>
      </div>
      <div className="tl-pagina">
        <Recorrido estado={estado} observacion={observacion} hojas={hojas} hacer={hacer} />
      </div>
    </div>
  );
}

interface PropsDeParte {
  readonly estado: EstadoDeTaller;
  readonly hacer: Dispatch<AccionDeTaller>;
}

/** Los programas que trae el taller, en lengüetas que asoman por encima del listado. */
function Lenguetas({ estado, hacer }: PropsDeParte): ReactElement {
  return (
    <ul className="tl-lenguetas" aria-label="Programas">
      {PROGRAMAS_DEL_TALLER.map(({ id, titulo, fuente, elegido }) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={estado.analisis.texto === fuente}
            onClick={() => {
              hacer({ tipo: 'poner-programa', fuente, elegido });
            }}
          >
            {titulo}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Las líneas de la salida que caben en la hoja. */
const LINEAS = 7;

const seVeAlgo = ({ analisis }: EstadoDeTaller, { fallos, principal }: Observacion): boolean =>
  analisis.errores.length > 0 || fallos.length > 0 || principal.fallo !== null || principal.salida.length > 0;

/** Una hoja suelta con lo que no va bien o con lo que ha escrito el programa. Sin nada que decir, no está. */
function Avisos({
  id,
  estado,
  observacion,
  hacer,
}: PropsDeParte & { readonly id: string; readonly observacion: Observacion }): ReactElement {
  const { errores } = estado.analisis;
  const [error] = errores;
  const [parada] = observacion.fallos;
  const { salida, fallo } = observacion.principal;
  return (
    <div className="tl-avisos" id={id} aria-live="polite" data-vacio={!seVeAlgo(estado, observacion)}>
      {error !== undefined ? (
        <>
          <p>
            <span className="tl-donde">{decirPosicion(error.tramo.inicio)}</span>{' '}
            <strong>
              <Marcado texto={error.mensaje} />
            </strong>{' '}
            <Marcado texto={error.motivo} />
          </p>
          <p>
            {error.arreglo === null ? (
              <Marcado texto={error.sugerencia} />
            ) : (
              <button
                type="button"
                className="tl-arreglo"
                onClick={() => {
                  hacer({ tipo: 'arreglar', error });
                }}
              >
                <Marcado texto={error.arreglo.rotulo} />
              </button>
            )}
          </p>
          <p className="tl-donde">
            {errores.length > 1 && `Hay ${errores.length} errores. `}
            Mientras, la caja sigue con el último programa que estaba bien.
          </p>
        </>
      ) : (
        <>
          {salida.length > 0 && (
            <pre className="tl-salida">
              {salida.slice(0, LINEAS).join('\n')}
              {salida.length > LINEAS && `\ny ${numeroEscrito(salida.length - LINEAS)} líneas más`}
            </pre>
          )}
          {fallo !== null && <ExplicacionDeFallo que="El programa se ha detenido." fallo={fallo} />}
          {fallo === null && parada !== undefined && (
            <ExplicacionDeFallo
              que={
                parada.cuantas === 1
                  ? `La partícula ${parada.primero.id} se ha quedado quieta.`
                  : `${numeroEscrito(parada.cuantas)} partículas se han quedado quietas.`
              }
              fallo={parada.primero.fallo}
            />
          )}
        </>
      )}
    </div>
  );
}

function ExplicacionDeFallo({
  que,
  fallo: { clase, sitio },
}: {
  readonly que: string;
  readonly fallo: FalloSituado;
}): ReactElement {
  const { mensaje, motivo } = EXPLICACION_DE_FALLO[clase];
  return (
    <p>
      <span className="tl-donde">{decirPosicion(sitio)}</span> <strong>{que}</strong>{' '}
      <Marcado texto={mensaje} /> <Marcado texto={motivo} />
    </p>
  );
}
