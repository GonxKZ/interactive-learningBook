/**
 * El plano de una ciudad, con las calles rápidas más anchas. Lo que ya se ha cerrado es una mancha que crece desde A, y en
 * ella se ve por qué calle se llegó a cada esquina. Alrededor están las que esperan en la cola, con lo que suman, y la que
 * va a salir lleva el borde más grueso.
 */
import { caminoHasta, colaDe, haLlegado } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/busqueda.ts';
import {
  COLUMNAS,
  columnaDe,
  ESQUINAS,
  filaDe,
  FILAS,
  LLEGADA,
  MUROS,
  SALIDA,
} from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/ciudad.ts';
import type { Esquina } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/ciudad.ts';
import { mesaDeLaCiudad } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/instrumento.ts';
import { cuantas } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/palabras.ts';
import {
  comoEsta,
  deEsquina,
  escribirCamino,
  escribirCola,
} from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { arbolDe, CALLES, muroDe, sueloDe, trazaDe } from './plano.ts';

type Props = PropsDeVista<typeof mesaDeLaCiudad>;

const LIBRE = 'libre';
const TODAS: readonly Esquina[] = Array.from({ length: ESQUINAS }, (_, esquina) => esquina);
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);
const letraDe = (esquina: Esquina): string | null =>
  esquina === SALIDA ? 'A' : esquina === LLEGADA ? 'B' : null;

// — El plano ———————————————————————————————————————————————————————————————————————————————————————————

const Suelo = ({ estado }: Pick<Props, 'estado'>) => (
  <svg className="ciudad__suelo" viewBox={`0 0 ${COLUMNAS} ${FILAS}`} aria-hidden="true">
    <path className="ciudad__manzanas" d={`M0 0H${COLUMNAS}V${FILAS}H0Z`} />
    {CALLES.map(({ segundos, ancho, traza }) => (
      <path key={segundos} className="ciudad__calle" d={traza} strokeWidth={ancho} />
    ))}
    <path className="ciudad__mancha" d={sueloDe(estado.cerradas)} />
    <path className="ciudad__arbol" d={arbolDe(estado)} />
    <path className="ciudad__muro" d={muroDe(estado.cortadas)} />
    {haLlegado(estado) && <path className="ciudad__camino" d={trazaDe(caminoHasta(LLEGADA, estado))} />}
  </svg>
);

/** Una esquina. De las que esperan se escribe lo que suman. */
function UnaEsquina({
  estado,
  esquina,
  suma,
  sale,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly esquina: Esquina;
  readonly suma: number | null;
  readonly sale: boolean;
}) {
  const letra = letraDe(esquina);
  const sitio: Medidas = { '--columna': columnaDe(esquina), '--fila': filaDe(esquina) };
  return (
    <span
      className="ciudad__esquina"
      data-como={comoEsta(estado, esquina)}
      data-sale={si(sale)}
      style={sitio}
      {...pieza(deEsquina(esquina))}
    >
      {(letra !== null || suma !== null) && (
        <span className="ciudad__placa" data-letra={si(letra !== null && suma === null)}>
          {letra !== null && <b>{letra}</b>} {suma !== null && <small data-valor>{suma}</small>}
        </span>
      )}
    </span>
  );
}

function Plano({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const cola = colaDe(estado);
  const suman = new Map(cola.map(({ esquina, lleva, falta }) => [esquina, lleva + falta]));
  const primera = haLlegado(estado) ? undefined : cola[0]?.esquina;
  return (
    <div className="ciudad__plano">
      <Suelo estado={estado} />
      {TODAS.map((esquina) => (
        <UnaEsquina
          key={esquina}
          estado={estado}
          esquina={esquina}
          suma={suman.get(esquina) ?? null}
          sale={esquina === primera}
          pieza={pieza}
        />
      ))}
    </div>
  );
}

// — Debajo ————————————————————————————————————————————————————————————————————————————————————————————

const Cuentas = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="ciudad__cuentas">
    <p {...pieza('cola')}>
      cola: <b data-valor>{escribirCola(estado)}</b>
    </p>
    <p {...pieza('camino')}>
      camino: <b data-valor>{escribirCamino(estado)}</b>
    </p>
    <p {...pieza('cerradas')}>
      <b data-valor>{cuantas(estado.cerradas.length, 'cerrada', 'cerradas')}</b>
    </p>
  </div>
);

/** Para cortar la esquina que se haya tocado. */
function Cortar({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const tocada = TODAS.find((esquina) => pieza(deEsquina(esquina))['data-elegida'] === '');
  const sirve = tocada !== undefined && letraDe(tocada) === null;
  const estaba = tocada !== undefined && estado.cortadas.includes(tocada);
  return (
    <p className="ciudad__cortar">
      {sirve && actuar !== null ? (
        <button
          type="button"
          className="toque"
          onClick={() => {
            actuar({ tipo: 'cortar', esquina: tocada });
          }}
        >
          {estaba ? 'abrir esa esquina' : 'cortar esa esquina'}
        </button>
      ) : (
        <small>toca una esquina para cortarla</small>
      )}
    </p>
  );
}

const Vista = ({ estado, escena, medio, paso, pieza, actuar }: Props) => (
  <Dibujo paso={paso} mira="[data-sale]">
    <div className="ciudad" data-se-corta={si(escena === LIBRE)}>
      <Plano estado={estado} pieza={pieza} />
      <div className="ciudad__debajo">
        <Cuentas estado={estado} pieza={pieza} />
        {escena === LIBRE && medio === 'pantalla' && <Cortar estado={estado} pieza={pieza} actuar={actuar} />}
      </div>
    </div>
  </Dibujo>
);

/** De la que se cierra a las que mejora va lo que suman ahora. */
const viajes = ({
  sucesos,
  anterior,
  estado,
}: Pick<Props, 'sucesos' | 'anterior' | 'estado'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'cierra') return [];
    const { esquina } = suceso.sale;
    return colaDe(estado).flatMap((una) =>
      estado.desde[una.esquina] === esquina && anterior?.lleva[una.esquina] !== una.lleva
        ? [
            {
              desde: deEsquina(esquina),
              hacia: deEsquina(una.esquina),
              que: String(una.lleva + una.falta),
            },
          ]
        : [],
    );
  });

// — Lo que se puede cambiar ————————————————————————————————————————————————————————————————————————————

const PISTAS = [0, 5, 10, 12, 20] as const;
const LOS_MUROS = [
  { valor: 'ninguno', rotulo: 'ninguno', cortadas: [] },
  { valor: 'recto', rotulo: 'recto', cortadas: MUROS.recto },
  { valor: 'enU', rotulo: 'en forma de U', cortadas: MUROS.enU },
] as const;

export default registrarVista(mesaDeLaCiudad, {
  Vista,
  viajes,
  ajustables: [LIBRE],
  ajustes: [
    {
      clase: 'elegir',
      id: 'pista',
      rotulo: 'Lo que promete la pista por calle',
      opciones: PISTAS.map((porCalle) => ({
        valor: String(porCalle),
        rotulo: porCalle === 0 ? 'nada, es Dijkstra' : `${porCalle} segundos`,
      })),
      leer: ({ porCalle }) => String(porCalle),
      poner: (configuracion, valor) => ({
        ...configuracion,
        porCalle: PISTAS.find((una) => String(una) === valor) ?? configuracion.porCalle,
      }),
    },
    {
      clase: 'elegir',
      id: 'muro',
      rotulo: 'El muro',
      opciones: LOS_MUROS.map(({ valor, rotulo }) => ({ valor, rotulo })),
      leer: ({ cortadas }) =>
        LOS_MUROS.find((muro) => muro.cortadas.length === cortadas.length)?.valor ?? 'ninguno',
      poner: (configuracion, valor) => ({
        ...configuracion,
        cortadas: LOS_MUROS.find((muro) => muro.valor === valor)?.cortadas ?? configuracion.cortadas,
      }),
    },
  ],
});
