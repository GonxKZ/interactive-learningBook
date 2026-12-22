/** La caja: las partículas que mueve el programa, y una elegida a la que se sigue de cerca. */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import type { Particula } from '#dominio/lenguaje-l/anfitrion.ts';
import { numeroEscrito } from '#dominio/lenguaje-l/numeros.ts';
import { escribirCorto } from '#dominio/lenguaje-l/taller/al-margen.ts';
import { Controlador, enCaja } from './controlador.ts';
import type { AccionDeTaller, EstadoDeTaller } from './estado.ts';
import { grabar } from './grabado.ts';
import { CANTIDADES, LADO } from './reparto.ts';
import type { Observacion } from './simulacion.ts';

interface PropsDeCaja {
  readonly estado: EstadoDeTaller;
  readonly observacion: Observacion;
  readonly hacer: Dispatch<AccionDeTaller>;
  readonly alObservar: (observacion: Observacion) => void;
}

/** Dentro va la hoja de avisos, que se posa sobre los datos de la partícula. */
export function Caja({
  estado,
  observacion,
  hacer,
  alObservar,
  children,
}: PropsWithChildren<PropsDeCaja>): ReactElement {
  const { programa, cuantas, siguiendo, enMarcha, partida } = estado;
  const { comprobado } = programa;
  const lienzo = useRef<HTMLCanvasElement>(null);
  const controlador = useRef<Controlador | null>(null);
  const [pintada, setPintada] = useState(false);
  const estelas = useMemo(() => grabar(comprobado), [comprobado]);

  // El orden importa: primero se abre la caja, y los demás efectos le dicen qué hacer.
  useEffect(() => {
    if (lienzo.current === null) return undefined;
    const suyo = new Controlador(lienzo.current, alObservar);
    controlador.current = suyo;
    return () => {
      suyo.cerrar();
      controlador.current = null;
    };
  }, [alObservar]);
  useEffect(() => {
    controlador.current?.programar({ comprobado, cuantas, numero: partida });
  }, [alObservar, comprobado, cuantas, partida]);
  useEffect(() => {
    controlador.current?.seguir(siguiendo);
  }, [alObservar, siguiendo]);
  useEffect(() => {
    controlador.current?.marchar(enMarcha);
  }, [alObservar, enMarcha]);

  return (
    <div className="tl-caja">
      <div className="tl-marco">
        <svg className="tl-grabado" viewBox={`0 0 ${LADO} ${LADO}`} aria-hidden="true" data-tapado={pintada}>
          {estelas.map(({ trazo, x, y }) => (
            <g key={`${x} ${y}`}>
              <path d={trazo} />
              <circle cx={x} cy={y} r={0.8} />
            </g>
          ))}
        </svg>
        <canvas
          ref={lienzo}
          className="tl-lienzo"
          aria-hidden="true"
          onPointerDown={(evento) => {
            const { currentTarget, pointerId, timeStamp } = evento;
            const donde = enCaja(currentTarget.getBoundingClientRect(), evento);
            const cual = controlador.current?.coger(donde, timeStamp);
            currentTarget.setPointerCapture(pointerId);
            setPintada(true);
            if (cual !== undefined) hacer({ tipo: 'seguir', cual });
          }}
          onPointerMove={(evento) => {
            const donde = enCaja(evento.currentTarget.getBoundingClientRect(), evento);
            controlador.current?.llevar(donde, evento.timeStamp);
          }}
          onPointerUp={() => controlador.current?.soltar()}
          onPointerCancel={() => controlador.current?.soltar()}
        />
      </div>
      <div className="tl-ficha">
        <div className="tl-mandos">
          <button
            type="button"
            className="tl-rueda"
            aria-pressed={enMarcha}
            onClick={() => {
              setPintada(true);
              hacer({ tipo: 'marcha', enMarcha: !enMarcha });
            }}
          >
            <svg viewBox="-12 -12 24 24" aria-hidden="true">
              <circle r="10" />
              <path d="M0 0V-7.5" className="tl-aguja" />
            </svg>
            <span className="tl-oculto">Poner en marcha</span>
          </button>
          <button
            type="button"
            className="tl-paso"
            disabled={enMarcha}
            onClick={() => {
              setPintada(true);
              controlador.current?.darUnPaso();
            }}
          >
            un paso
          </button>
          <button
            type="button"
            className="tl-paso"
            onClick={() => {
              hacer({ tipo: 'reiniciar' });
            }}
          >
            desde el principio
          </button>
        </div>
        <label className="tl-cuantas">
          <span>Partículas</span>
          <input
            type="range"
            min={0}
            max={CANTIDADES.length - 1}
            step={1}
            value={Math.max(
              0,
              CANTIDADES.findIndex((una) => una === cuantas),
            )}
            aria-valuetext={numeroEscrito(cuantas)}
            onChange={({ target }) => {
              hacer({ tipo: 'cuantas', cuantas: CANTIDADES[target.valueAsNumber] ?? cuantas });
            }}
          />
          <output>{numeroEscrito(cuantas)}</output>
        </label>
        <div className="tl-bajo-mandos">
          <DatosDeParticula
            cual={siguiendo}
            cuantas={cuantas}
            observacion={observacion}
            alCambiar={(cual) => {
              hacer({ tipo: 'seguir', cual });
            }}
          />
          {children}
        </div>
      </div>
    </div>
  );
}

const CAMPOS = ['x', 'y', 'vx', 'vy', 'edad'] as const satisfies readonly (keyof Particula)[];

/** Los campos de la partícula que se sigue, antes y después del último paso. */
function DatosDeParticula({
  cual,
  cuantas,
  observacion,
  alCambiar,
}: {
  readonly cual: number;
  readonly cuantas: number;
  readonly observacion: Observacion;
  readonly alCambiar: (cual: number) => void;
}): ReactElement {
  return (
    <table className="tl-datos">
      <caption>
        <label>
          Partícula{' '}
          <input
            type="number"
            min={0}
            max={cuantas - 1}
            value={cual}
            onChange={({ target }) => {
              if (Number.isInteger(target.valueAsNumber)) alCambiar(target.valueAsNumber);
            }}
          />
        </label>
      </caption>
      <tbody>
        {CAMPOS.map((campo) => (
          <tr key={campo}>
            <th scope="row">{campo}</th>
            <td>{escribirCorto(observacion.antes[campo])}</td>
            <td className="tl-despues">
              {Object.is(observacion.antes[campo], observacion.despues[campo])
                ? ''
                : escribirCorto(observacion.despues[campo])}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
