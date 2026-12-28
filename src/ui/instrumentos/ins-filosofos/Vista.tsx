/**
 * La mesa redonda, vista desde arriba. Quien se sienta coge silla, y cada palillo que coge se lo acerca con un brazo. Si le
 * falta uno que tiene otro, sale una flecha hacia él por fuera de la mesa. Cuando esperan los cinco, las flechas dan la vuelta.
 */
import { mesaDeLosFilosofos } from '#dominio/instrumentos/ins-filosofos/instrumento.ts';
import {
  elSiguiente,
  PLANES,
  puedenSeguir,
  sillasLibres,
  TODOS,
  turnoDe,
} from '#dominio/instrumentos/ins-filosofos/mesa.ts';
import type { NombreDePlan } from '#dominio/instrumentos/ins-filosofos/mesa.ts';
import { COMO_SE_LLAMA, describir, queHaria } from '#dominio/instrumentos/ins-filosofos/palabras.ts';
import { deFilosofo, dePalillo, quienesSiguen } from '#dominio/instrumentos/ins-filosofos/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import {
  brazosDe,
  burbujasDe,
  cabezaDe,
  esperasDe,
  gradosDe,
  platosDe,
  puestoDe,
  rayasDe,
  TABLERO,
} from './redonda.ts';
import type { Punto } from './redonda.ts';

type Props = PropsDeVista<typeof mesaDeLosFilosofos>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);
const enElSitio = ({ x, y }: Punto): Medidas => ({ '--x': x, '--y': y });

// — Lo que no se toca ———————————————————————————————————————————————————————————————————————————————

const raya = ([desde, hasta]: readonly [Punto, Punto]): string =>
  `M${desde.x} ${desde.y}L${hasta.x} ${hasta.y}`;

/** El tablero, y encima de cada uno, su silla, sus hombros y sus brazos. De quien piensa, las burbujas. */
const Cuerpos = ({ estado }: Pick<Props, 'estado'>) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle className="redonda__tablero" cx="50" cy="50" r={TABLERO} />
    {TODOS.map((quien) =>
      estado.van[quien] === 'piensa' ? (
        <g key={quien} className="redonda__piensa">
          {burbujasDe(quien).map(({ x, y, radio }) => (
            <circle key={radio} cx={x} cy={y} r={radio} />
          ))}
        </g>
      ) : (
        <g key={quien}>
          <g transform={`rotate(${gradosDe(quien)} 50 50)`}>
            <rect className="redonda__silla" x="43.5" y="0.2" width="13" height="2.2" rx="1.1" />
            <ellipse className="redonda__hombros" cx="50" cy="9.6" rx="10.6" ry="4" />
          </g>
          {brazosDe(estado, quien).map((brazo) => (
            <path key={raya(brazo)} className="redonda__brazo" d={raya(brazo)} />
          ))}
        </g>
      ),
    )}
  </svg>
);

const Platos = ({ estado }: Pick<Props, 'estado'>) =>
  TODOS.flatMap((quien) => {
    const comidas = estado.comidas[quien] ?? 0;
    return platosDe(estado, quien).map((sitio, cual, todos) => (
      <span key={`${quien}-${cual}`} className="redonda__plato" style={enElSitio(sitio)} aria-hidden>
        {comidas > 0 && cual === todos.length - 1 && <b>{comidas}</b>}
      </span>
    ));
  });

/** Las flechas de los que esperan, y una raya por cada vez que han mirado en vano. */
const Esperas = ({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    {esperasDe(estado).map(({ de, a, traza, punta, grados }) => (
      <g key={de} className="redonda__espera" {...relacion(deFilosofo(de), deFilosofo(a))}>
        <path d={traza} />
        <path
          className="redonda__punta"
          d="M0 0L-5 -2.6V2.6Z"
          transform={`translate(${punta.x} ${punta.y}) rotate(${grados})`}
        />
      </g>
    ))}
    {TODOS.map((quien) => (
      <path key={quien} className="redonda__rayas" d={rayasDe(estado, quien).map(raya).join('')} />
    ))}
  </svg>
);

// — Las piezas —————————————————————————————————————————————————————————————————————————————————————

/** Cada uno con su número. Si alguien lo ha pedido, lleva colgada una etiqueta con el de quien va después. */
const Palillos = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) =>
  TODOS.map((palillo) => {
    const { grados, como, ...sitio } = puestoDe(estado, palillo);
    const siguiente = elSiguiente(estado, palillo, estado.plan);
    const medidas: Medidas = { ...enElSitio(sitio), '--g': `${grados}deg` };
    return (
      <span
        key={palillo}
        className="redonda__palillo"
        data-como={como}
        style={medidas}
        {...pieza(dePalillo(palillo))}
      >
        <i aria-hidden />
        <b>{palillo}</b>
        {siguiente !== null && <small>{siguiente}</small>}
      </span>
    );
  });

const Filosofos = ({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) =>
  TODOS.map((quien) => (
    <span
      key={quien}
      className="redonda__filosofo"
      data-lleva={estado.van[quien]}
      data-ahora={si(sucesos.some((suceso) => suceso.quien === quien))}
      style={enElSitio(cabezaDe(estado, quien))}
      {...pieza(deFilosofo(quien))}
    >
      <b>{quien}</b>
    </span>
  ));

/** Las sillas que hay, con las libres en firme y el hueco de las que ya se han cogido. */
function Sillas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const libres = sillasLibres(estado, estado.plan);
  return (
    <div className="redonda__sillas" {...pieza('sillas')}>
      <span aria-hidden>
        {Array.from({ length: PLANES[estado.plan].sillas }, (_, cual) => (
          <i key={cual} data-libre={si(cual < libres)} />
        ))}
      </span>
      <small>sillas</small>
    </div>
  );
}

// — Al pie ——————————————————————————————————————————————————————————————————————————————————————

function Siguen({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const cuantos = puedenSeguir(estado, estado.plan).length;
  return (
    <p className="redonda__siguen" data-nadie={si(cuantos === 0)}>
      <span {...pieza('siguen')}>
        {cuantos === 0 ? 'No puede seguir ' : cuantos === 1 ? 'Puede seguir ' : 'Pueden seguir '}
        <b data-valor>{quienesSiguen(estado)}</b>
      </span>
    </p>
  );
}

const Leyenda = () => (
  <p className="redonda__leyenda">
    <small>
      <i data-que="plato" aria-hidden />
      comidas
    </small>
    <small>
      <i data-que="rayas" aria-hidden />
      miradas en vano
    </small>
  </p>
);

/** Quien pulsa hace de planificador: elige a quién le toca, y ese hace lo que puede. */
const Turnos = ({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>) => (
  <div className="redonda__turnos">
    {TODOS.map((quien) => (
      <button
        key={quien}
        type="button"
        disabled={actuar === null}
        aria-label={describir({ tipo: 'mueve', quien }, estado)}
        onClick={() => {
          actuar?.({ tipo: 'mueve', quien });
        }}
      >
        <b>{quien}</b> <small>{queHaria(turnoDe(estado, quien, estado.plan))}</small>
      </button>
    ))}
  </div>
);

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

const Vista = ({ estado, sucesos, escena, paso, medio, pieza, relacion, actuar }: Props) => (
  <Dibujo paso={paso} mira="[data-ahora]">
    <div className="redonda">
      <div className="redonda__hoja">
        <Cuerpos estado={estado} />
        <Platos estado={estado} />
        <Esperas estado={estado} relacion={relacion} />
        <Palillos estado={estado} pieza={pieza} />
        <Filosofos estado={estado} sucesos={sucesos} pieza={pieza} />
        <Sillas estado={estado} pieza={pieza} />
      </div>
      <Leyenda />
      <Siguen estado={estado} pieza={pieza} />
      {escena === LIBRE && medio === 'pantalla' && <Turnos estado={estado} actuar={actuar} />}
    </div>
  </Dibujo>
);

const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap(({ quien, que, palillo }): readonly Viaje[] => {
    if (que === 'se-sienta') return [{ desde: 'sillas', hacia: deFilosofo(quien), que: 'silla' }];
    if (palillo === null) return [];
    const [filosofo, suyo] = [deFilosofo(quien), dePalillo(palillo)];
    return que === 'coge'
      ? [{ desde: suyo, hacia: filosofo, que: String(palillo) }]
      : [{ desde: filosofo, hacia: suyo, que: que === 'suelta' ? String(palillo) : '¿libre?' }];
  });

const NOMBRES = [
  'izquierdo',
  'uno-al-reves',
  'numerados',
  'una-silla-menos',
  'lo-suelta',
  'por-turno',
] as const;
const esPlan = (valor: string): valor is NombreDePlan => NOMBRES.some((nombre) => nombre === valor);

export default registrarVista(mesaDeLosFilosofos, {
  Vista,
  viajes,
  ajustables: [LIBRE],
  ajustes: [
    {
      clase: 'elegir',
      id: 'plan',
      rotulo: 'El plan',
      opciones: NOMBRES.map((nombre) => ({ valor: nombre, rotulo: COMO_SE_LLAMA[nombre] })),
      leer: ({ plan }) => plan,
      poner: (configuracion, valor) => (esPlan(valor) ? { ...configuracion, plan: valor } : configuracion),
    },
  ],
});
