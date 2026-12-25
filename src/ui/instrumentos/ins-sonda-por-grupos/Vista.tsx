/**
 * Ocho grupos en corro, con sus dieciséis casillas a la vista, y los saltos son cuerdas que cruzan por dentro. Yendo de uno
 * en uno las cuerdas van por el borde y todos acaban en el mismo sitio. Con saltos que crecen se reparten.
 */
import { cabeOtra, CASILLAS, vaciasDe } from '#dominio/instrumentos/ins-sonda-por-grupos/corro.ts';
import type { Grupo } from '#dominio/instrumentos/ins-sonda-por-grupos/corro.ts';
import { mesaDelCorro } from '#dominio/instrumentos/ins-sonda-por-grupos/instrumento.ts';
import type { Hallazgo } from '#dominio/instrumentos/ins-sonda-por-grupos/motor.ts';
import { deGrupo } from '#dominio/instrumentos/ins-sonda-por-grupos/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useUltimoTocado } from '../comun/tocado.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { cuerdasDe, sitioDe } from './ruedo.ts';

type Props = PropsDeVista<typeof mesaDelCorro>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — Los grupos ——————————————————————————————————————————————————————————————————————————————————

type Casilla = 'llena' | 'seguida' | 'borrada' | 'vacia';

/** Las dieciséis, juntas las que están igual. En la tabla están mezcladas, y para saltar da lo mismo. */
const casillasDe = (grupo: Grupo): readonly Casilla[] => [
  ...Array.from({ length: grupo.llenas }, (): Casilla => 'llena'),
  ...grupo.claves.map((): Casilla => 'seguida'),
  ...Array.from({ length: grupo.borradas }, (): Casilla => 'borrada'),
  ...Array.from({ length: vaciasDe(grupo) }, (): Casilla => 'vacia'),
];

const ACABA_BIEN: Readonly<Record<Hallazgo, boolean | null>> = {
  lleno: null,
  entra: true,
  esta: true,
  corta: false,
  'no-quedan': false,
};

function Grupos({
  estado: { grupos, camino },
  sucesos,
  elegido,
  pieza,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza'> & { readonly elegido: number | null }) {
  const halla = sucesos.flatMap((suceso) => (suceso.tipo === 'mira' ? [suceso.halla] : []))[0];
  const bien = halla === undefined ? null : ACABA_BIEN[halla];
  return grupos.map((grupo, lugar) => {
    const { x, y } = sitioDe(lugar);
    const suSitio: Medidas = { '--x': x, '--y': y };
    const ahora = halla !== undefined && camino.at(-1) === lugar;
    return (
      <span
        key={lugar}
        className="corro__grupo"
        data-lleno={si(!cabeOtra(grupo))}
        data-visto={si(camino.includes(lugar))}
        data-ahora={si(ahora)}
        data-fin={ahora && bien !== null ? (bien ? 'bien' : 'mal') : undefined}
        data-elegido={si(lugar === elegido)}
        style={suSitio}
        {...pieza(deGrupo(lugar))}
      >
        <span className="corro__rotulo">
          <i>{lugar}</i>
          <b>{grupo.claves.join('')}</b>
        </span>
        <span className="corro__casillas">
          {casillasDe(grupo).map((casilla, cual) => (
            <i key={cual} data-esta={casilla} />
          ))}
        </span>
      </span>
    );
  });
}

// — Los saltos ——————————————————————————————————————————————————————————————————————————————————

function Saltos({ estado: { camino, paso }, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const cuerdas = cuerdasDe(camino);
  return (
    <>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {cuerdas.map(({ de, a, traza, punta, grados }, lugar) => (
          <g key={de} data-ultima={si(lugar === cuerdas.length - 1)} {...relacion(deGrupo(de), deGrupo(a))}>
            <path d={traza} />
            <path
              className="corro__punta"
              d="M0 0L-4.5 -2.4V2.4Z"
              transform={`translate(${punta.x} ${punta.y}) rotate(${grados})`}
            />
          </g>
        ))}
      </svg>
      {cuerdas.map(({ de, a }, lugar) => {
        const [desde, hasta] = [sitioDe(de), sitioDe(a)];
        const suSitio: Medidas = { '--x': (desde.x + hasta.x) / 2, '--y': (desde.y + hasta.y) / 2 };
        return (
          <small key={de} className="corro__salto" style={suSitio}>
            {paso === 'creciente' ? lugar + 1 : 1}
          </small>
        );
      })}
    </>
  );
}

// — Al pie ——————————————————————————————————————————————————————————————————————————————————————

function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { enCurso, acabadas, camino, miradas } = estado;
  const clave = (enCurso ?? acabadas.at(-1))?.clave;
  return (
    <p className="corro__cuentas">
      <span {...pieza('clave')}>
        {clave === undefined ? 'Ninguna clave ha empezado' : `La ${clave} ha mirado `}
        {camino.length > 0 && <b data-valor>{camino.join(', ')}</b>}
      </span>
      <span {...pieza('miradas')}>
        {acabadas.length > 1 || miradas > camino.length ? 'Entre todas, ' : 'En total, '}
        <b data-valor>
          {miradas} {miradas === 1 ? 'grupo' : 'grupos'}
        </b>
      </span>
    </p>
  );
}

const TOCABLES = Array.from({ length: 8 }, (_, lugar) => ({
  nombre: String(lugar),
  piezas: [deGrupo(lugar)],
}));

const Mandos = ({
  estado: { grupos, enCurso },
  elegido,
  actuar,
}: Pick<Props, 'estado' | 'actuar'> & { readonly elegido: number }) => {
  const grupo = grupos[elegido];
  const parado = actuar === null || enCurso !== null;
  return (
    <div className="corro__mandos">
      <button
        type="button"
        disabled={parado}
        onClick={() => {
          actuar?.({ tipo: 'cambiar', grupo: elegido });
        }}
      >
        {grupo !== undefined && cabeOtra(grupo) ? 'Llena' : 'Vacía'} el {elegido}
      </button>
      <button
        type="button"
        disabled={parado}
        onClick={() => {
          actuar?.({ tipo: 'buscar', clave: 'x', desde: elegido });
        }}
      >
        Busca desde el {elegido}
      </button>
    </div>
  );
};

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

function Vista({ estado, sucesos, escena, paso, medio, pieza, relacion, actuar }: Props) {
  const conMandos = escena === LIBRE && medio === 'pantalla';
  const elegido = Number(useUltimoTocado(TOCABLES, pieza) ?? 0);
  const medidas: Medidas = { '--casillas': CASILLAS };
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <div className="corro" style={medidas}>
        <div className="corro__ruedo">
          <Saltos estado={estado} relacion={relacion} />
          <Grupos estado={estado} sucesos={sucesos} elegido={conMandos ? elegido : null} pieza={pieza} />
        </div>
        <Cuentas estado={estado} pieza={pieza} />
        {conMandos && <Mandos estado={estado} elegido={elegido} actuar={actuar} />}
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos, estado }: Pick<Props, 'sucesos' | 'estado'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'mira') return [];
    const anterior = estado.camino.at(-2);
    const desde = suceso.salto === 0 || anterior === undefined ? 'clave' : deGrupo(anterior);
    return [{ desde, hacia: deGrupo(suceso.grupo), que: suceso.clave }];
  });

export default registrarVista(mesaDelCorro, { Vista, viajes });
