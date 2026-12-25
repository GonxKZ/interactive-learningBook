/**
 * Dos ramas con sus nidos. Cada clave es un huevo, y un hilo lo une con su otro nido. La que llega echa a la que estaba, y
 * la echada se va por su hilo a la otra rama. Con los hilos se ve quién se disputa los nidos: un grupo cabe mientras no
 * tenga más huevos que nidos.
 */
import { mesaDelCuco } from '#dominio/instrumentos/ins-cuco-expulsiones/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-cuco-expulsiones/motor.ts';
import { enCifra } from '#dominio/instrumentos/ins-cuco-expulsiones/palabras.ts';
import { deCasilla, deClave, elGrupo } from '#dominio/instrumentos/ins-cuco-expulsiones/piezas.ts';
import { casillaDe } from '#dominio/instrumentos/ins-cuco-expulsiones/tablas.ts';
import type { Tabla } from '#dominio/instrumentos/ins-cuco-expulsiones/tablas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useUltimoTocado } from '../comun/tocado.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { enElAireDe, hilosDe } from './hilos.ts';

type Props = PropsDeVista<typeof mesaDelCuco>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — Las ramas ———————————————————————————————————————————————————————————————————————————————————

const CIFRA: Readonly<Record<Tabla, string>> = { 0: 'unidades', 1: 'decenas' };

function Rama({
  estado: { tablas, enElAire },
  tabla,
  elegida,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly tabla: Tabla; readonly elegida: number | null }) {
  return (
    <div className="cuco__rama" data-tabla={tabla + 1}>
      <small className="cuco__cifra">{CIFRA[tabla]}</small>
      {tablas[tabla].map((clave, casilla) => {
        const sitio = { tabla, casilla };
        const esperada = enElAire?.hacia === tabla && casillaDe(enElAire.clave, tabla) === casilla;
        return (
          <span
            key={casilla}
            className="cuco__nido"
            data-vacio={si(clave === null)}
            data-esperado={si(esperada)}
            data-elegido={si(elegida === casilla)}
            {...pieza(deCasilla(sitio))}
          >
            <i>{casilla}</i>
            {clave !== null && (
              <span className="cuco__huevo" data-en={tabla + 1} {...pieza(deClave(clave))}>
                <b>{clave}</b>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

// — Los hilos ———————————————————————————————————————————————————————————————————————————————————

function Hilos({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { enElAire, rendido, tablas } = estado;
  const { claves, casillas } = elGrupo(estado);
  const volando = enElAireDe(estado);
  const suSitio: Medidas = { '--x': volando?.x ?? 0, '--y': volando?.y ?? 0 };
  return (
    <div className="cuco__aire" data-no-caben={si(claves.length > casillas.length)}>
      <div className="cuco__lienzo">
        <svg viewBox={`0 0 ${tablas[0].length} 1`} preserveAspectRatio="none" aria-hidden="true">
          {hilosDe(estado).map(({ clave, hacia, arriba, abajo, delGrupo }) => (
            <path
              key={clave}
              data-del-grupo={si(delGrupo)}
              data-volando={si(enElAire?.clave === clave)}
              d={`M${arriba} 0L${abajo} 1`}
              {...relacion(deClave(clave), deCasilla(hacia))}
            />
          ))}
        </svg>
        {enElAire !== null && (
          <span
            className="cuco__huevo"
            data-en="aire"
            data-hacia={enElAire.hacia === 0 ? 'arriba' : 'abajo'}
            data-rendida={si(rendido)}
            style={suSitio}
            {...pieza(deClave(enElAire.clave))}
          >
            <b>{enElAire.clave}</b>
          </span>
        )}
      </div>
    </div>
  );
}

// — Al pie ——————————————————————————————————————————————————————————————————————————————————————

const Cuentas = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => {
  const { claves, casillas } = elGrupo(estado);
  return (
    <p className="cuco__cuentas">
      <span data-no-caben={si(claves.length > casillas.length)} {...pieza('grupo')}>
        {estado.enElAire === null ? 'El grupo mayor: ' : 'Su grupo: '}
        <b data-valor>
          {enCifra(claves.length, 'clave')} para {enCifra(casillas.length, 'casilla')}
        </b>
      </span>
      <span {...pieza('expulsiones')}>
        expulsiones <b data-valor>{estado.expulsiones}</b>
      </span>
    </p>
  );
};

const tocables = (tabla: Tabla, casillas: number, primera: number) =>
  Array.from({ length: casillas }, (_, casilla) => ({
    nombre: String(casilla),
    piezas: [deCasilla({ tabla, casilla })],
  })).toSorted(
    (una, otra) => Number(una.nombre !== String(primera)) - Number(otra.nombre !== String(primera)),
  );

/** La casilla que se ha tocado en cada tabla son las dos cifras de la clave. */
function useLaElegida({ tablas }: Estado, pieza: Props['pieza']) {
  const unidades = Number(useUltimoTocado(tocables(0, tablas[0].length, 2), pieza) ?? 0);
  const decenas = Number(useUltimoTocado(tocables(1, tablas[1].length, 7), pieza) ?? 0);
  return { unidades, decenas, clave: 10 * decenas + unidades };
}

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

function Vista({ estado, escena, paso, medio, pieza, relacion, actuar }: Props) {
  const conMandos = escena === LIBRE && medio === 'pantalla';
  const elegida = useLaElegida(estado, pieza);
  const medidas: Medidas = { '--casillas': estado.tablas[0].length };
  return (
    <Dibujo paso={paso} mira='[data-en="aire"]'>
      <div className="cuco" style={medidas}>
        <Rama estado={estado} tabla={0} elegida={conMandos ? elegida.unidades : null} pieza={pieza} />
        <Hilos estado={estado} pieza={pieza} relacion={relacion} />
        <Rama estado={estado} tabla={1} elegida={conMandos ? elegida.decenas : null} pieza={pieza} />
        <div className="cuco__pie">
          <Cuentas estado={estado} pieza={pieza} />
          {conMandos && (
            <button
              type="button"
              disabled={actuar === null || estado.enElAire !== null}
              onClick={() => {
                actuar?.({ tipo: 'meter', clave: elegida.clave });
              }}
            >
              Mete la {elegida.clave}
            </button>
          )}
        </div>
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] =>
    suceso.tipo !== 'se-posa'
      ? []
      : [
          {
            desde: deCasilla({
              tabla: suceso.tabla === 0 ? 1 : 0,
              casilla: casillaDe(suceso.clave, suceso.tabla === 0 ? 1 : 0),
            }),
            hacia: deCasilla({ tabla: suceso.tabla, casilla: suceso.casilla }),
            que: String(suceso.clave),
          },
        ],
  );

export default registrarVista(mesaDelCuco, { Vista, viajes });
