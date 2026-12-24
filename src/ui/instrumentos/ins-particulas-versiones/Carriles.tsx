import type { CSSProperties } from 'react';
import {
  CARRILES,
  carrilesDe,
  ultimaVuelta,
  vueltasDe,
} from '#dominio/instrumentos/ins-particulas-versiones/carriles.ts';
import type { Carril, EstadoDeCarriles } from '#dominio/instrumentos/ins-particulas-versiones/carriles.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { AtributosDePieza } from '#ui/laboratorio/vista.ts';
import { aprovechados, planoDe, tiraDe } from './geometria.ts';

interface Props {
  readonly estado: EstadoDeCarriles;
  readonly pieza: (id: IdPieza) => AtributosDePieza;
}
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;
const medidas = (suyas: Medidas): Medidas => suyas;

const SIGNO: Readonly<Record<Carril['como'], string>> = {
  vacio: '',
  'de-otra-celda': '×',
  espera: '',
  'es-ella': '=',
  lejos: '·',
  suma: '+',
};

/** Lo que sobresale de la caja el punto de una partícula que está pegada a la pared. */
const BORDE = 0.08;

/** La celda en el registro, la vecina que pasa con lo que alcanza y una raya a cada una de las que empuja. */
function Caja({ estado }: { readonly estado: EstadoDeCarriles }) {
  const { lado, celdas, puntos, pasa, venia, empujones } = planoDe(estado);
  const viene =
    pasa === null || venia === null ? { x: 0, y: 0 } : { x: venia.x - pasa.x, y: venia.y - pasa.y };
  const camino = medidas({ '--viene-x': `${viene.x}px`, '--viene-y': `${viene.y}px` });
  const [desde, cuanto] = [-BORDE, lado + 2 * BORDE];
  return (
    <svg viewBox={`${desde} ${desde} ${cuanto} ${cuanto}`} aria-hidden>
      {celdas.map(({ celda, x, y, ancho, alto, mira, suya }) => (
        <rect
          key={celda}
          className="carriles-celda"
          x={x}
          y={y}
          width={ancho}
          height={alto}
          data-mira={mira ? '' : undefined}
          data-suya={suya ? '' : undefined}
        />
      ))}
      {pasa !== null && (
        <>
          {/* Lo que alcanza se corta en la pared, así que va dentro de otro del tamaño de la caja. */}
          <svg width={lado} height={lado}>
            <circle className="carriles-pasa carriles-alcance" style={camino} cx={pasa.x} cy={pasa.y} r={1} />
          </svg>
          <circle className="carriles-pasa carriles-halo" style={camino} cx={pasa.x} cy={pasa.y} r={0.13} />
        </>
      )}
      {pasa !== null &&
        empujones.map(({ id, x, y }) => (
          <line key={id} className="carriles-empuje" x1={pasa.x} y1={pasa.y} x2={x} y2={y} pathLength={1} />
        ))}
      {puntos.map(({ id, x, y, papel }) => (
        <circle
          key={id}
          className="carriles-punto"
          data-papel={papel}
          cx={x}
          cy={y}
          r={papel === 'en-el-registro' ? 0.075 : 0.055}
        />
      ))}
    </svg>
  );
}

export function Carriles({ estado, pieza }: Props) {
  const { vecina } = ultimaVuelta(estado);
  const { sitios, ventana } = tiraDe(estado);
  const { suman, pasados, faltan } = aprovechados(estado);
  const total = vueltasDe(estado);
  return (
    <div className="carriles" style={medidas({ '--sitios': sitios.length })}>
      <div className="carriles-arriba">
        <div className="carriles-caja" {...pieza('caja')}>
          <Caja estado={estado} />
        </div>
        <div className="carriles-cuenta" {...pieza('cuenta')}>
          <p>
            <span>Pasa la</span>
            <b>{vecina === null ? '·' : estado.particulas[vecina]?.id}</b>
          </p>
          <p>
            <span>Vuelta</span>
            <b data-valor>
              {estado.vuelta} de {total}
            </b>
          </p>
          <p {...pieza('cuenta/sumas')}>
            <span>Empujones</span>
            <b data-valor>{suman}</b>
          </p>
          <p>
            <span>Carriles sin sumar</span>
            <b>{pasados - suman}</b>
          </p>
          <span
            className="carriles-barra"
            aria-hidden
            style={medidas({
              '--suman': suman,
              '--pasados': pasados,
              '--todos': Math.max(1, pasados + faltan),
            })}
          />
        </div>
      </div>
      <div className="carriles-registro" {...pieza('registro')}>
        <p>
          <span>
            {estado.version === 'P6'
              ? 'La memoria, y lo que se carga'
              : 'La memoria, en bloques de dieciséis'}
          </span>
        </p>
        <span
          className="carriles-memoria"
          aria-hidden
          style={medidas({ '--desde': ventana.desde, '--cuantos': ventana.cuantos })}
        >
          {sitios.map(({ sitio, suyo, empieza }) => (
            <i key={sitio} data-suyo={suyo ? '' : undefined} data-empieza={empieza ? '' : undefined} />
          ))}
        </span>
        <div className="carriles-fila">
          {carrilesDe(estado).map((carril, cual) => (
            <span
              key={cual}
              className="carriles-carril"
              data-como={carril.como}
              data-mitad={cual === CARRILES / 2 ? '' : undefined}
              {...pieza(`registro/carril-${cual}`)}
            >
              <b>{carril.como === 'vacio' ? '' : carril.particula}</b>
              <i aria-hidden>{SIGNO[carril.como]}</i>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
