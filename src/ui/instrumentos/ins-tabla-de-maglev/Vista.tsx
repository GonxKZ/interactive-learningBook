/**
 * Una rueda con una casilla en cada hueco. En el centro está la lista de quien juega, dibujada: una raya de cada casilla a la
 * siguiente. La parte que ya ha recorrido va en firme, y los saltos de este turno, en grueso.
 *
 * Cuando falta alguien, la tabla de antes se queda en una rueda más pequeña, dentro de la nueva, y cada casilla cae al lado de la
 * suya. Las que han cambiado sin motivo llevan un cerco.
 */
import type { ReactNode } from 'react';
import {
  cambioEn,
  cuantasTiene,
  cuantosCambios,
  elDelTurno,
  losDeTodos,
  losQueJuegan,
  mesaDeMaglev,
} from '#dominio/instrumentos/ins-tabla-de-maglev/instrumento.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-tabla-de-maglev/instrumento.ts';
import { casillaDe, estaLlena, listaDe } from '#dominio/instrumentos/ins-tabla-de-maglev/tabla.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { LADO, ruedaDe } from './rueda.ts';
import type { Punto, Rueda } from './rueda.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeMaglev>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Dónde cae cada casilla ——————————————————————————————————————————————————————— */

const em = (cuanto: number): string => `${cuanto.toFixed(4)}em`;
const en = (sitio: Punto | undefined): Medidas => ({ '--x': em(sitio?.x ?? 0), '--y': em(sitio?.y ?? 0) });
/** Cada servidor lleva siempre el mismo color, el de su puesto entre todos. */
const colorDe = (estado: Estado, id: string | null | undefined): number | undefined => {
  const puesto = losDeTodos(estado).findIndex((uno) => uno.id === id);
  return puesto === -1 ? undefined : puesto;
};
const nombreDe = (estado: Estado, id: string | null | undefined): string =>
  losDeTodos(estado).find((uno) => uno.id === id)?.nombre ?? '';

/* — La lista de quien juega ————————————————————————————————————————————————————————— */

const raya = (paradas: readonly number[], { puntas }: Rueda): string =>
  paradas
    .flatMap((casilla) => puntas[casilla] ?? [])
    .map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`)
    .join('');

function LaLista({ estado, rueda, pieza }: { readonly rueda: Rueda } & Con<'estado' | 'pieza'>) {
  const { casillas, reparto } = estado;
  const suyo = elDelTurno(estado);
  if (suyo === undefined) return null;
  const { ultimo, miradas } = reparto;
  const paradas = ultimo?.paradas ?? [];
  const vistas = miradas[suyo.id] ?? 0;
  const hasta = reparto.atascado ? vistas + paradas.length : vistas;
  /** Los saltos de este turno empiezan en la última casilla que se quedó. */
  const primera = hasta - paradas.length;
  const deEste = [...(primera > 0 ? [casillaDe(suyo, primera - 1, casillas)] : []), ...paradas];
  const recorridas = Array.from({ length: hasta }, (_, vez) => casillaDe(suyo, vez, casillas));
  return (
    <div className="maglev-lista" {...pieza('lista')}>
      <svg viewBox={`${-LADO / 2} ${-LADO / 2} ${LADO} ${LADO}`} aria-hidden="true">
        <path d={raya([...listaDe(suyo, casillas), casillaDe(suyo, casillas, casillas)], rueda)} />
        <path className="maglev-recorrida" d={raya(recorridas, rueda)} />
        <path className="maglev-salto" d={raya(deEste, rueda)} />
        {paradas.map((casilla, i) => (
          <circle
            key={casilla}
            cx={rueda.puntas[casilla]?.x.toFixed(3)}
            cy={rueda.puntas[casilla]?.y.toFixed(3)}
            r="0.25"
            data-libre={i === paradas.length - 1 && !reparto.atascado ? '' : undefined}
          />
        ))}
      </svg>
    </div>
  );
}

/** Con la tabla llena, el centro queda libre para contar lo que ha cambiado. */
function ElCentro({ estado }: Con<'estado'>): ReactNode {
  if (!estaLlena(estado.reparto)) return null;
  const sin = cuantosCambios(estado, 'sin-motivo');
  return (
    <p className="maglev-centro" data-actual>
      {estado.antes === null ? (
        <b>llena</b>
      ) : (
        <>
          <span>
            <b>{cuantosCambios(estado, 'con-motivo')}</b> con motivo
          </span>
          <span data-mal={sin > 0 ? '' : undefined}>
            <b>{sin}</b> sin motivo
          </span>
          <span>
            <b>{cuantosCambios(estado, 'igual')}</b> iguales
          </span>
        </>
      )}
    </p>
  );
}

/* — La rueda —————————————————————————————————————————————————————————————————— */

function LaRueda({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { casillas, reparto, antes } = estado;
  const llena = estaLlena(reparto);
  const rueda = ruedaDe(casillas, antes !== null);
  /** La que se acaba de mirar, o la primera si no se ha empezado. */
  const mira = llena ? null : (reparto.ultimo?.paradas.at(-1) ?? 0);
  const medidas: Medidas = {
    '--casilla': em(rueda.grande),
    '--vieja': em(rueda.chica),
    '--cerco': `${String(rueda.cerco)}px`,
    '--libre': em(rueda.libre),
  };
  return (
    <div className="maglev-rueda" style={medidas} {...pieza('tabla')}>
      {llena ? null : <LaLista estado={estado} rueda={rueda} pieza={pieza} />}
      <ElCentro estado={estado} />
      {antes?.tabla.map((suyo, i) => (
        <span
          key={i}
          className="maglev-antes"
          style={en(rueda.viejas[i])}
          data-de={colorDe(estado, suyo)}
          data-cambio={cambioEn(estado, i) ?? undefined}
        >
          <span>{nombreDe(estado, suyo)}</span>
        </span>
      ))}
      {reparto.tabla.map((suyo, i) => (
        <span
          key={i}
          className="maglev-casilla"
          style={en(rueda.casillas[i])}
          data-de={colorDe(estado, suyo)}
          data-cambio={cambioEn(estado, i) ?? undefined}
          data-actual={i === mira ? '' : undefined}
          {...pieza(`casilla/${i}`)}
        >
          <small>{i}</small>
          {suyo === null ? null : <b>{nombreDe(estado, suyo)}</b>}
        </span>
      ))}
    </div>
  );
}

/* — Los servidores ————————————————————————————————————————————————————————————— */

function LosServidores({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const juegan = losQueJuegan(estado);
  const suyo = elDelTurno(estado);
  const jugando = !estaLlena(estado.reparto);
  return (
    <div className="maglev-servidores">
      {losDeTodos(estado).map(({ id, nombre }, puesto) => {
        const ahora = juegan.find((uno) => uno.id === id);
        return (
          <div
            key={id}
            className="maglev-servidor"
            data-turno={jugando && id === suyo?.id ? '' : undefined}
            data-caido={ahora === undefined ? '' : undefined}
          >
            <p {...pieza(id)}>
              <b data-de={puesto}>{nombre}</b>
              {ahora === undefined ? (
                <small>no está</small>
              ) : (
                <>
                  <small>desde {ahora.empieza}</small>
                  <small>salta {ahora.salta}</small>
                  <small data-valor>tiene {cuantasTiene(estado, id)}</small>
                </>
              )}
            </p>
            {medio === 'pantalla' && (
              <button
                type="button"
                disabled={actuar === null || (ahora !== undefined && juegan.length === 1)}
                aria-label={`${nombre} ${ahora === undefined ? 'vuelve' : 'se cae'}`}
                onClick={() => actuar?.({ tipo: 'toca', quien: id })}
              >
                {ahora === undefined ? 'vuelve' : 'se cae'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso} mira="[data-actual]">
    <div className="maglev-ancho banco__desliza">
      <div className="maglev-mesa">
        <LaRueda estado={estado} pieza={pieza} />
        <LosServidores estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
      </div>
    </div>
  </Dibujo>
);

/** La casilla que se acaba de llenar viene de su servidor. */
const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'turno') return [];
    const { ultimo, atascado } = suceso.queda.reparto;
    const casilla = ultimo?.paradas.at(-1);
    return ultimo === null || casilla === undefined || atascado
      ? []
      : [{ desde: ultimo.quien, hacia: `casilla/${casilla}`, que: nombreDe(suceso.queda, ultimo.quien) }];
  });

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'lista',
    rotulo: 'La lista de cada uno sale',
    clase: 'elegir',
    opciones: [
      { valor: 'nombre', rotulo: 'de su nombre' },
      { valor: 'puesto', rotulo: 'de su puesto' },
    ],
    leer: ({ lista }) => lista,
    poner: (configuracion, valor) => ({ ...configuracion, lista: valor === 'puesto' ? 'puesto' : 'nombre' }),
  },
  {
    id: 'casillas',
    rotulo: 'Casillas',
    clase: 'elegir',
    opciones: [
      { valor: '13', rotulo: '13' },
      { valor: '19', rotulo: '19' },
    ],
    leer: ({ casillas }) => String(casillas),
    poner: (configuracion, valor) => ({ ...configuracion, casillas: valor === '19' ? 19 : 13 }),
  },
  {
    id: 'servidores',
    rotulo: 'Servidores',
    clase: 'numero',
    minimo: 3,
    maximo: 5,
    leer: ({ servidores }) => servidores,
    poner: (configuracion, servidores) => ({ ...configuracion, servidores }),
  },
];

export default registrarVista(mesaDeMaglev, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['por-turnos', 'con-el-resto'],
});
