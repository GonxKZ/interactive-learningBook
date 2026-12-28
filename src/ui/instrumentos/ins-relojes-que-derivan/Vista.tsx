/**
 * Un papel que baja diez minutos en cada paso y dos plumas que escriben en él. La raya del centro es la hora buena. Cada pluma
 * se va hacia un lado, según se tuerza su reloj, y cuando pregunta vuelve de un tirón, casi a la raya.
 *
 * El papel es siempre igual de ancho: caben las cuatro horas del reloj que más se aparta. Debajo está lo que eso le hace a un
 * mensaje y a su respuesta.
 */
import {
  cadaHora,
  desfaseDe,
  enMs,
  laHora,
  loQueMarca,
  mesaDeLosRelojes,
  NOMBRE,
  segunLosRelojes,
  separados,
} from '#dominio/instrumentos/ins-relojes-que-derivan/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-relojes-que-derivan/instrumento.ts';
import {
  CADA,
  DERIVAS,
  MINUTOS_POR_PASO,
  PASOS,
  QUIENES,
  seAparta,
  toca,
  trazo,
} from '#dominio/instrumentos/ins-relojes-que-derivan/relojes.ts';
import type { Cada, Quien } from '#dominio/instrumentos/ins-relojes-que-derivan/relojes.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosRelojes>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Cada cuánto preguntan ————————————————————————————————————————————————————————— */

const ROTULO: Readonly<Record<Cada, string>> = { 0: 'nunca', 120: '2 horas', 60: '1 hora', 10: '10 min' };

function CadaCuanto({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  return (
    <div className="plumas-cada">
      <p>
        Preguntan la hora cada…
        <small>
          hora buena <b>{laHora(estado.pasos).replace(/^las? /u, '')}</b>
        </small>
      </p>
      {CADA.map((cada) =>
        medio === 'papel' ? (
          <span key={cada} data-puesta={cada === estado.cada ? '' : undefined}>
            {ROTULO[cada]}
          </span>
        ) : (
          <button
            key={cada}
            type="button"
            aria-pressed={cada === estado.cada}
            disabled={actuar === null}
            onClick={() => actuar?.({ tipo: 'cada', cada })}
          >
            {ROTULO[cada]}
          </button>
        ),
      )}
    </div>
  );
}

/* — Los relojes ————————————————————————————————————————————————————————————————— */

function UnReloj({
  estado,
  quien,
  pieza,
  actuar,
  medio,
}: { readonly quien: Quien } & Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const deriva = estado.derivas[quien];
  const lugar = DERIVAS.indexOf(deriva);
  return (
    <div className="plumas-reloj" data-quien={quien}>
      <span {...pieza(quien)}>
        <b>{NOMBRE[quien]}</b> <small>{cadaHora(deriva)}</small>
        <small data-valor>{loQueMarca(desfaseDe(estado, quien))}</small>
      </span>
      {medio === 'pantalla' &&
        ([-1, 1] as const).map((hacia) => (
          <button
            key={hacia}
            type="button"
            disabled={actuar === null || DERIVAS[lugar + hacia] === undefined}
            aria-label={`${hacia === 1 ? '+' : '−'}: el reloj de ${NOMBRE[quien]}, más ${hacia === 1 ? 'deprisa' : 'despacio'}`}
            onClick={() => actuar?.({ tipo: 'tuerce', quien, hacia })}
          >
            {hacia === 1 ? '+' : '−'}
          </button>
        ))}
    </div>
  );
}

/* — El papel ———————————————————————————————————————————————————————————————————— */

/** Lo que cabe a cada lado de la raya, en milisegundos. */
const CABE = seAparta(50, PASOS * MINUTOS_POR_PASO) * 1.04;
/** Dónde cae un desfase, de cien. */
const enX = (desfase: number): number => 50 + (50 * desfase) / CABE;
const enY = (paso: number): number => (100 * paso) / PASOS;

/** La raya de una pluma: baja torcida, y al preguntar vuelve de lado. */
function rayaDe(estado: Estado, quien: Quien): string {
  return trazo(estado, quien, estado.pasos)
    .map(({ antes, desfase }, paso) =>
      paso === 0
        ? `M${enX(0)} 0`
        : `L${enX(antes)} ${enY(paso)}${antes === desfase ? '' : `H${enX(desfase)}`}`,
    )
    .join('');
}

const HORAS = Array.from({ length: (PASOS * MINUTOS_POR_PASO) / 60 + 1 }, (_, hora) => hora);

function ElPapel({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { pasos } = estado;
  const preguntan = Array.from({ length: pasos + 1 }, (_, paso) => paso).filter((paso) => toca(estado, paso));
  return (
    <div className="plumas-papel" {...pieza('papel')}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {HORAS.map((hora) => (
          <path key={hora} className="plumas-hora" d={`M0 ${enY(hora * 6)}H100`} />
        ))}
        {preguntan.map((paso) => (
          <path key={paso} className="plumas-pregunta" d={`M0 ${enY(paso)}H100`} />
        ))}
        <path className="plumas-buena" d="M50 0V100" />
        {QUIENES.map((quien) => (
          <path key={quien} className="plumas-raya" data-quien={quien} d={rayaDe(estado, quien)} />
        ))}
      </svg>
      {QUIENES.map((quien) => {
        const punta: Medidas = { '--x': `${enX(desfaseDe(estado, quien))}%`, '--y': `${enY(pasos)}%` };
        return <i key={quien} data-quien={quien} style={punta} />;
      })}
      <small data-donde="atrasa">atrasa</small>
      <small data-donde="adelanta">adelanta</small>
    </div>
  );
}

/* — Lo que se separan ——————————————————————————————————————————————————————————— */

function LoQueSeSeparan({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const dicen = segunLosRelojes(estado);
  return (
    <div className="plumas-final">
      <p {...pieza('separados')}>
        <small>están a</small>
        <b data-valor>{enMs(Math.abs(separados(estado)))}</b>
      </p>
      <p {...pieza('respuesta')}>
        <small>Bea contesta a los 10 ms</small>
        <small>
          los relojes dicen {enMs(Math.abs(dicen))} {dicen >= 0 ? 'después' : 'antes'}
        </small>
        <b data-valor>{dicen >= 0 ? 'en su orden' : 'al revés'}</b>
      </p>
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <CadaCuanto estado={estado} actuar={actuar} medio={medio} />
    <div className="plumas-relojes">
      {QUIENES.map((quien) => (
        <UnReloj key={quien} estado={estado} quien={quien} pieza={pieza} actuar={actuar} medio={medio} />
      ))}
    </div>
    <ElPapel estado={estado} pieza={pieza} />
    <LoQueSeSeparan estado={estado} pieza={pieza} />
  </Dibujo>
);

export default registrarVista(mesaDeLosRelojes, { Vista });
