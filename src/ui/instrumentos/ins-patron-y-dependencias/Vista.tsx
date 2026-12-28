/**
 * Arriba, los trabajos de un patrón y las líneas de lo que necesita cada uno. Va gruesa la cadena que más tarda, y con el mismo
 * trazo se marca abajo, porque de ahí no se baja. Cada trabajo lleva una muesca por momento, y se van llenando.
 *
 * Abajo, una fila por hilo y el tiempo hacia la derecha, siempre a la misma escala: el ancho entero es todo el trabajo hecho
 * por uno solo. Con más hilos las barras acaban antes, y no pasan de la raya de la cadena.
 */
import {
  comoVa,
  comparado,
  cuantosTrabajan,
  elFinal,
  elGrafo,
  elReparto,
  enMarcha,
  enMomentos,
  haAcabado,
  lleva,
  loMinimo,
  mesaDePatrones,
  PATRON,
  seSabe,
} from '#dominio/instrumentos/ins-patron-y-dependencias/instrumento.ts';
import type {
  Como,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-patron-y-dependencias/instrumento.ts';
import {
  HILOS_COMO_MUCHO,
  laCadena,
  PATRONES,
  todoElTrabajo,
  unoSolo,
} from '#dominio/instrumentos/ins-patron-y-dependencias/patrones.ts';
import type { Patron } from '#dominio/instrumentos/ins-patron-y-dependencias/patrones.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDePatrones>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Los trabajos ——————————————————————————————————————————————————————————————— */

/** Cuántos caben en la fila más llena. */
const EN_UNA_FILA: Readonly<Record<Patron, number>> = {
  tareas: 8,
  franjas: 8,
  mitades: 4,
  saltos: 8,
  tuberia: 6,
  'tuberia-ancha': 6,
  eventos: 4,
};
/** Lo que baja una fila, de cien. */
function altura(estado: Estado, fila: number): number {
  const ultima = Math.max(...elGrafo(estado).map((uno) => uno.fila));
  return ultima === 0 ? 50 : (100 * fila) / ultima;
}

const MARCA: Readonly<Record<Como, Marca | undefined>> = {
  espera: 'apagada',
  'sin-saber': 'vacia',
  'se-puede': undefined,
  'en-marcha': 'activa',
  acabado: 'usada',
};

function UnTrabajo({ estado, trabajo, pieza }: { readonly trabajo: number } & Con<'estado' | 'pieza'>) {
  const suyo = elGrafo(estado)[trabajo];
  if (suyo === undefined || !seSabe(estado, trabajo)) return null;
  const { id, dice, dura, fila, x } = suyo;
  const ahora = enMarcha(estado).some((uno) => uno.trabajo === trabajo);
  const van = lleva(estado, trabajo);
  const medidas: Medidas = {
    '--x': `${100 * x}%`,
    '--y': altura(estado, fila) / 100,
    '--ancho': `${100 / EN_UNA_FILA[estado.patron]}%`,
  };
  return (
    <span
      className="formas-caja patron-trabajo"
      style={medidas}
      data-marca={ahora ? 'activa' : MARCA[comoVa(estado, trabajo)]}
      data-actual={ahora ? '' : undefined}
      {...pieza(`trabajo/${id}`)}
    >
      <b>{dice}</b>
      <span aria-hidden="true">
        {Array.from({ length: dura }, (_, i) => (
          <i key={i} data-hecho={i < van ? '' : undefined} />
        ))}
      </span>
    </span>
  );
}

function LosTrabajos({ estado, pieza, relacion }: Con<'estado' | 'pieza' | 'relacion'>) {
  const grafo = elGrafo(estado);
  const { trabajos: cadena } = laCadena(grafo);
  const enLaCadena = (antes: number, despues: number): boolean => {
    const lugar = cadena.indexOf(antes);
    return loMinimo(estado) !== null && lugar !== -1 && cadena[lugar + 1] === despues;
  };
  const { nombre, que } = PATRON[estado.patron];
  return (
    <div className="patron-trabajos" {...pieza('trabajos')}>
      <p>
        <b>{nombre}</b> <span>{que}</span>
      </p>
      <div className="patron-grafo">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {grafo.flatMap((suyo, i) =>
            seSabe(estado, i)
              ? suyo.necesita.map((antes) => {
                  const otro = grafo[antes];
                  return otro === undefined ? null : (
                    <path
                      key={`${antes} ${i}`}
                      d={`M${100 * otro.x} ${altura(estado, otro.fila)}L${100 * suyo.x} ${altura(estado, suyo.fila)}`}
                      data-cadena={enLaCadena(antes, i) ? '' : undefined}
                      {...relacion(`trabajo/${suyo.id}`, `trabajo/${otro.id}`)}
                    />
                  );
                })
              : [],
          )}
        </svg>
        {grafo.map((suyo, i) => (
          <UnTrabajo key={suyo.id} estado={estado} trabajo={i} pieza={pieza} />
        ))}
      </div>
    </div>
  );
}

/* — Los hilos ————————————————————————————————————————————————————————————————— */

function LosHilos({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { patron, hilos, momento } = estado;
  const grafo = elGrafo(estado);
  const todo = todoElTrabajo(grafo);
  const deCien = (momentos: number): string => `${(100 * momentos) / todo}%`;
  const minimo = loMinimo(estado);
  const reparto = elReparto(estado).filter(({ desde }) => desde < momento);
  const rayas: Medidas = { '--cadena': deCien(minimo ?? 0), '--solo': deCien(unoSolo(patron)) };
  return (
    <div className="patron-hilos">
      <div className="patron-tiempos" {...pieza('hilos')}>
        <p>
          <b data-valor>{cuantosTrabajan(estado)}</b>
        </p>
        <div style={rayas}>
          {Array.from({ length: hilos }, (_, hilo) => (
            <div key={hilo} className="patron-hilo">
              {reparto
                .filter((uno) => uno.hilo === hilo)
                .map(({ trabajo, desde, hasta }) => {
                  const barra: Medidas = {
                    '--desde': deCien(desde),
                    '--largo': deCien(Math.min(hasta, momento) - desde),
                  };
                  return <i key={trabajo} style={barra} data-ahora={hasta >= momento ? '' : undefined} />;
                })}
            </div>
          ))}
          {minimo !== null && <i className="patron-raya" data-de="cadena" />}
          <i className="patron-raya" data-de="solo" />
        </div>
      </div>
      {medio === 'pantalla' && (
        <div className="patron-cuantos">
          <button
            type="button"
            disabled={actuar === null || hilos === HILOS_COMO_MUCHO}
            onClick={() => actuar?.({ tipo: 'hilos', hilos: hilos + 1 })}
          >
            + hilo
          </button>
          <button
            type="button"
            disabled={actuar === null || hilos === 1}
            onClick={() => actuar?.({ tipo: 'hilos', hilos: hilos - 1 })}
          >
            − hilo
          </button>
        </div>
      )}
    </div>
  );
}

function LoQueTarda({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const minimo = loMinimo(estado);
  const acabado = haAcabado(estado);
  return (
    <div className="patron-final">
      <p {...pieza('tiempo')}>
        <b data-valor>{acabado ? `acaba en ${elFinal(estado)}` : `momento ${estado.momento}`}</b>
        <small>
          {acabado ? (
            comparado(estado)
          ) : (
            <>
              <i /> uno solo, {unoSolo(estado.patron)}
            </>
          )}
        </small>
      </p>
      <p {...pieza('cadena')}>
        <b data-valor>{minimo === null ? 'aún no se sabe' : enMomentos(minimo)}</b>
        <small>
          <i data-de="cadena" /> la cadena más larga
        </small>
      </p>
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <div className="patron-ancho banco__desliza">
      <LosTrabajos estado={estado} pieza={pieza} relacion={relacion} />
    </div>
    <LosHilos estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    <LoQueTarda estado={estado} pieza={pieza} />
  </Dibujo>
);

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'patron',
    rotulo: 'El patrón',
    clase: 'elegir',
    opciones: PATRONES.map((patron) => ({ valor: patron, rotulo: PATRON[patron].nombre })),
    leer: ({ patron }) => patron,
    poner: (configuracion, valor) => ({
      ...configuracion,
      patron: PATRONES.find((uno) => uno === valor) ?? configuracion.patron,
    }),
  },
];

export default registrarVista(mesaDePatrones, {
  Vista,
  ajustes,
  ajustables: ['mitades-con-cuatro', 'tuberia-con-tres'],
});
