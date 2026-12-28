/**
 * Cuatro máquinas, una por fila, y el tiempo hacia la derecha. En cada fila, la franja es de donde sale su plazo y la aguja,
 * cuándo se le acaba. De cada aguja salen las peticiones de voto hacia las otras filas. Si la franja es corta, todas las agujas
 * caen antes de que llegue ninguna petición, y los votos ya están dados.
 *
 * El dibujo se estira para que quepa la franja, así que la regla de diez milisegundos es larga con poco margen y corta con
 * mucho. Debajo, una torre por mandato, con un cuadro por voto.
 */
import { enMs, mesaDeLosPlazos, NOMBRE } from '#dominio/instrumentos/ins-plazos-de-eleccion/instrumento.ts';
import {
  MAQUINAS,
  MARGENES,
  MAYORIA,
  MEDIDAS,
  PLAZO,
  quienManda,
  sinLider,
  VIAJE,
} from '#dominio/instrumentos/ins-plazos-de-eleccion/elecciones.ts';
import type { Eleccion, Mandato, Maquina } from '#dominio/instrumentos/ins-plazos-de-eleccion/elecciones.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosPlazos>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — De dónde sale el plazo ————————————————————————————————————————————————————— */

/** Los márgenes del capítulo, cada uno con lo que se tardó. */
function LosMargenes({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="plazos-margenes">
      <p className="formas__titulo">
        <span {...pieza('margen')}>Plazos de {PLAZO} ms a…</span>
      </p>
      {MARGENES.map((margen) => {
        const { mitad } = MEDIDAS[margen];
        const elegido = margen === estado.eleccion.margen;
        return (
          <div key={margen} data-elegido={elegido ? '' : undefined}>
            {medio === 'papel' ? (
              <span className="plazos-rotulo">{PLAZO + margen}</span>
            ) : (
              <button
                type="button"
                aria-pressed={elegido}
                disabled={actuar === null}
                aria-label={`Plazos de ${PLAZO} a ${PLAZO + margen} milisegundos`}
                onClick={() => actuar?.({ tipo: 'margen', margen })}
              >
                {PLAZO + margen}
              </button>
            )}
            <span className="plazos-medido" {...pieza(`margen/${margen}`)}>
              <b data-valor>{mitad ?? '>10 s'}</b>
            </span>
          </div>
        );
      })}
      <p className="plazos-pie">La mitad de las veces tarda menos, en ms</p>
    </div>
  );
}

/* — Un mandato, máquina a máquina ——————————————————————————————————————————————— */

interface Ventana {
  readonly desde: number;
  readonly hasta: number;
}

/** Los plazos que se dibujan: los del último mandato o, si no ha habido ninguno, los que acaban de poner. */
const plazosDe = ({ mandatos, servidores }: Eleccion): Mandato['plazos'] =>
  mandatos.at(-1)?.plazos ?? {
    s2: servidores.s2.espera,
    s3: servidores.s3.espera,
    s4: servidores.s4.espera,
    s5: servidores.s5.espera,
  };

/** Desde el primer plazo que podía salir hasta que han vuelto las respuestas de la primera, o un poco más. */
function ventanaDe(eleccion: Eleccion): Ventana {
  const plazos = Object.values(plazosDe(eleccion));
  const desde = Math.min(...plazos.map(({ puesto }) => puesto)) + PLAZO;
  const primera = eleccion.mandatos.at(-1)?.candidatas[0]?.cuando ?? desde;
  const holgura = 2 * VIAJE.hasta;
  return { desde: desde - 1, hasta: Math.max(desde + eleccion.margen + holgura, primera + holgura) };
}

const FILA = 100 / MAQUINAS.length;
const enSuFila = (maquina: Maquina): number => (MAQUINAS.indexOf(maquina) + 0.5) * FILA;
const enSuSitio = (x: number, maquina: Maquina): Medidas => ({
  '--x': `${x}%`,
  '--y': `${enSuFila(maquina)}%`,
});

function UnaMaquina({
  estado: { eleccion },
  maquina,
  x,
  pieza,
}: { readonly maquina: Maquina; readonly x: (cuando: number) => number } & Con<'estado' | 'pieza'>) {
  const mandato = eleccion.mandatos.at(-1);
  const { puesto, vence } = plazosDe(eleccion)[maquina];
  const suya = mandato?.candidatas.find(({ quien }) => quien === maquina);
  const votada = mandato?.peticiones.find(({ a, vota }) => a === maquina && vota)?.de;
  const manda = quienManda(eleccion) === maquina;
  const medidas: Medidas = {
    '--franja': `${x(puesto + PLAZO)}%`,
    '--ancho': `${x(puesto + PLAZO + eleccion.margen) - x(puesto + PLAZO)}%`,
    '--aguja': `${x(vence)}%`,
  };
  return (
    <div className="plazos-fila" style={medidas} data-manda={manda ? '' : undefined}>
      <span className="plazos-nombre" {...pieza(maquina)}>
        <b>{NOMBRE[maquina]}</b>
        <small data-valor>
          {manda
            ? 'líder'
            : suya !== undefined
              ? `${suya.votos} ${suya.votos === 1 ? 'voto' : 'votos'}`
              : votada === undefined
                ? 'espera'
                : `vota a ${NOMBRE[votada]}`}
        </small>
      </span>
      <span className="plazos-tiempo">
        <i className="plazos-franja" />
        {mandato !== undefined && x(vence) <= 100 && (
          <i className="plazos-aguja" data-presentada={suya === undefined ? undefined : ''} />
        )}
      </span>
    </div>
  );
}

/** Las peticiones que ha habido, y los votos que vuelven. */
function Mensajes({ eleccion, x }: { readonly eleccion: Eleccion; readonly x: (cuando: number) => number }) {
  const mandato = eleccion.mandatos.at(-1);
  if (mandato === undefined) return null;
  const { peticiones, gana } = mandato;
  return (
    <>
      <svg className="plazos-mensajes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {peticiones.map(({ de, a, sale, llega, vota }) => (
          <path
            key={`${de} ${a}`}
            d={`M${x(sale)} ${enSuFila(de)}L${x(llega)} ${enSuFila(a)}`}
            data-vota={vota ? '' : undefined}
          />
        ))}
        {peticiones
          .filter(({ vota, vuelve }) => vota && vuelve <= eleccion.ahora)
          .map(({ de, a, llega, vuelve }) => (
            <path
              key={`${a} ${de}`}
              className="plazos-voto"
              d={`M${x(llega)} ${enSuFila(a)}L${x(vuelve)} ${enSuFila(de)}`}
            />
          ))}
      </svg>
      {peticiones.map(({ de, a, llega, vota }) => (
        <i
          key={`${de} ${a}`}
          className="plazos-llega"
          data-vota={vota ? '' : undefined}
          style={enSuSitio(x(llega), a)}
        />
      ))}
      {gana !== null && <i className="plazos-gana" style={enSuSitio(x(gana.cuando), gana.quien)} />}
    </>
  );
}

function LaEleccion({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { eleccion } = estado;
  const { desde, hasta } = ventanaDe(eleccion);
  const x = (cuando: number): number => (100 * (cuando - desde)) / (hasta - desde);
  const regla: Medidas = { '--ancho': `${(100 * 10) / (hasta - desde)}%` };
  return (
    <div className="plazos-eleccion">
      {MAQUINAS.map((maquina) => (
        <UnaMaquina key={maquina} estado={estado} maquina={maquina} x={x} pieza={pieza} />
      ))}
      <div className="plazos-encima">
        <Mensajes eleccion={eleccion} x={x} />
      </div>
      <div className="plazos-regla" style={regla}>
        <i />
        <small>10 ms</small>
      </div>
      <p className="plazos-leyenda">
        <span>
          <i className="plazos-franja" /> aquí acaba el plazo
        </span>
        <span>
          <i className="plazos-aguja" data-presentada="" /> se presenta
        </span>
        <span>
          <i className="plazos-llega" /> llega tarde
        </span>
      </p>
    </div>
  );
}

/* — Los mandatos y el líder ————————————————————————————————————————————————————— */

/** Una torre por mandato, con los votos de cada una de las que se han presentado. */
function LosMandatos({
  estado: { eleccion },
  pieza,
  actuar,
  medio,
}: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="plazos-mandatos">
      <div className="banco__desliza">
        <div className="plazos-torres" {...pieza('mandatos')}>
          <small className="plazos-raya">{MAYORIA} votos</small>
          {eleccion.mandatos.map(({ numero, candidatas, gana }, i) => (
            <span
              key={numero}
              className="plazos-torre"
              data-actual={i === eleccion.mandatos.length - 1 ? '' : undefined}
              data-gana={gana === null ? undefined : ''}
              {...pieza(`mandato-${numero}`)}
            >
              <span>
                {candidatas.map(({ quien, votos }) => (
                  <i key={quien} data-gana={votos >= MAYORIA ? '' : undefined}>
                    {Array.from({ length: votos }, (_, voto) => (
                      <i key={voto} />
                    ))}
                  </i>
                ))}
              </span>
              <small>{numero}</small>
            </span>
          ))}
        </div>
      </div>
      {medio === 'pantalla' && (
        <button type="button" disabled={actuar === null} onClick={() => actuar?.({ tipo: 'otra' })}>
          otros plazos
        </button>
      )}
    </div>
  );
}

function ElLider({ estado: { eleccion }, pieza }: Con<'estado' | 'pieza'>) {
  const quien = quienManda(eleccion);
  const van = enMs(sinLider(eleccion));
  return (
    <p className="plazos-lider" {...pieza('lider')}>
      <b data-valor>
        {quien === null ? `Sin líder desde hace ${van}` : `${NOMBRE[quien]} es líder a los ${van}`}
      </b>
    </p>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <LosMargenes estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    <LaEleccion estado={estado} pieza={pieza} />
    <div>
      <ElLider estado={estado} pieza={pieza} />
      <LosMandatos estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    </div>
  </Dibujo>
);

export default registrarVista(mesaDeLosPlazos, { Vista });
