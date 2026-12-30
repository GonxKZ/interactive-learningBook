/**
 * Una rejilla con una fila por clase de nodo y una columna por operación. Los marcos son los archivos: con funciones virtuales
 * van a lo ancho, y con el visitante y el `variant`, a lo alto. Una fila o una columna nueva cruza los marcos que hay que abrir,
 * y ahí queda un hueco.
 *
 * Encima está la cuenta, con el nodo al que se está llegando. El salto que elige la fila entra por la izquierda y el que elige
 * la columna, por arriba.
 */
import {
  elQueToca,
  haAcabado,
  loQueLleva,
  mesaDelDobleDespacho,
  NOMBRE,
  NOMBRE_DE_MANERA,
} from '#dominio/instrumentos/ins-doble-despacho/instrumento.ts';
import {
  casilla,
  clasesDe,
  CUENTA,
  dondeAcaba,
  guardaLasClases,
  hayQueAbrir,
  MANERAS,
  MEDIDAS,
  operacionesDe,
  SALTOS,
  valeEl,
} from '#dominio/instrumentos/ins-doble-despacho/despacho.ts';
import type { Clase, Operacion } from '#dominio/instrumentos/ins-doble-despacho/despacho.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelDobleDespacho>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/** Lo que hace cada trozo de código, en dos palabras. */
const HACE: Readonly<Record<Operacion, Readonly<Record<Clase, string>>>> = {
  evalua: {
    numero: 'su valor',
    variable: 'lo que valga',
    binaria: 'a, b y opera',
    negada: 'cambia el signo',
  },
  escribe: { numero: 'la cifra', variable: 'la letra', binaria: 'a, signo y b', negada: 'un menos y a' },
  cuenta: { numero: 'uno', variable: 'uno', binaria: 'uno, a y b', negada: 'uno y a' },
};

/* — Cómo está escrito ———————————————————————————————————————————————————————— */

function LasManeras({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="despacho-maneras" {...pieza('manera')}>
      {MANERAS.map((manera) => {
        const elegida = manera === estado.manera;
        return (
          <div key={manera} data-elegida={elegida ? '' : undefined}>
            {medio === 'papel' ? (
              <span className="despacho-rotulo">{NOMBRE_DE_MANERA[manera]}</span>
            ) : (
              <button
                type="button"
                aria-pressed={elegida}
                disabled={actuar === null}
                onClick={() => actuar?.({ tipo: 'manera', manera })}
              >
                {NOMBRE_DE_MANERA[manera]}
              </button>
            )}
            <span className="despacho-medido" {...pieza(`manera/${manera}`)}>
              <b data-valor>
                {haAcabado(estado) ? MEDIDAS[manera].saltos : '?'}{' '}
                {MEDIDAS[manera].saltos === 1 && haAcabado(estado) ? 'salto' : 'saltos'} por nodo
              </b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* — La cuenta ————————————————————————————————————————————————————————————————— */

/** El orden en que se escribe la cuenta, con los sitios de sus nodos. */
const ESCRITA = ['(', 2, 1, 3, ')', 0, '(', 5, 4, 6, ')'] as const;

function LaCuenta({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { llegados, aMedias, operacion } = estado;
  return (
    <div className="despacho-cuenta" {...pieza('cuenta')}>
      {ESCRITA.map((uno, i) => {
        if (typeof uno === 'string') return <span key={i}>{uno}</span>;
        const hecho = dondeAcaba(uno) < llegados;
        const ahora = aMedias ? uno === llegados : uno === llegados - 1;
        return (
          <span
            key={i}
            className="formas-caja despacho-nodo"
            data-marca={ahora ? 'activa' : hecho ? 'usada' : undefined}
            data-actual={ahora ? '' : undefined}
            {...pieza(`nodo-${uno}`)}
          >
            <b>{CUENTA[uno]?.dice}</b>
            <small>
              {hecho && operacion === 'evalua' ? String(valeEl(uno)).replace('-', '−') : '\u00A0'}
            </small>
          </span>
        );
      })}
    </div>
  );
}

/* — La rejilla ———————————————————————————————————————————————————————————————— */

function LaRejilla({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { manera, operacion: haciendo, llegados, aMedias } = estado;
  const [clases, operaciones] = [clasesDe(estado), operacionesDe(estado)];
  const abrir = hayQueAbrir(manera, estado);
  const deFilas = guardaLasClases(manera);
  // El nodo por el que se va: el que ha dado el primer salto o el último que ha llegado.
  const sitio = aMedias ? llegados : llegados - 1;
  const fila = CUENTA[sitio]?.clase;
  const enSuCasilla = fila !== undefined && !aMedias;
  const medidas: Medidas = { '--filas': clases.length, '--columnas': operaciones.length };
  return (
    <div
      className="despacho-rejilla"
      style={medidas}
      data-archivos={deFilas ? 'filas' : 'columnas'}
      {...pieza('casillas')}
    >
      <small className="despacho-leyenda">un marco, un archivo</small>
      {operaciones.map((operacion, i) => (
        <span
          key={operacion}
          className="despacho-operacion"
          style={{ gridColumn: i + 2 }}
          data-turno={operacion === haciendo && (manera !== 'visitante' || enSuCasilla) ? '' : undefined}
          data-abrir={abrir.includes(operacion) ? '' : undefined}
          {...pieza(`operacion/${operacion}`)}
        >
          {NOMBRE[operacion]}
        </span>
      ))}
      {clases.map((clase, i) => (
        <span
          key={clase}
          className="despacho-clase"
          style={{ gridRow: i + 2 }}
          data-turno={clase === fila ? '' : undefined}
          data-abrir={abrir.includes(clase) ? '' : undefined}
          {...pieza(`clase/${clase}`)}
        >
          {NOMBRE[clase]}
        </span>
      ))}
      {(deFilas ? clases : operaciones).map((uno, i) => (
        <i
          key={uno}
          className="despacho-archivo"
          data-abrir={abrir.includes(uno) ? '' : undefined}
          style={
            deFilas ? { gridRow: i + 2, gridColumn: '1 / -1' } : { gridColumn: i + 2, gridRow: '1 / -1' }
          }
        />
      ))}
      {clases.flatMap((clase, y) =>
        operaciones.map((operacion, x) => {
          const como = casilla(manera, estado, clase, operacion);
          return (
            <span
              key={`${clase} ${operacion}`}
              className="despacho-casilla"
              style={{ gridRow: y + 2, gridColumn: x + 2 }}
              data-como={como ?? undefined}
              data-ahora={enSuCasilla && clase === fila && operacion === haciendo ? '' : undefined}
            >
              {como === 'falta' ? 'falta' : HACE[operacion][clase]}
            </span>
          );
        }),
      )}
    </div>
  );
}

/* — Lo que se añade y lo que sale ———————————————————————————————————————————————— */

function LoQueSale({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { manera, llegados, aMedias, conNegada, conCuenta } = estado;
  const saltos = SALTOS[manera] * llegados + (aMedias ? 1 : 0);
  const lleva = loQueLleva(estado);
  const toca = elQueToca(estado);
  return (
    <div className="despacho-final">
      <p {...pieza('saltos')}>
        <b data-valor>{`${saltos} ${saltos === 1 ? 'salto' : 'saltos'}`}</b>
      </p>
      <p {...pieza('resultado')}>
        {haAcabado(estado) ? 'Sale ' : lleva === '' ? 'Nada todavía. Le toca al ' : 'Lleva '}
        <code data-valor>{lleva === '' ? toca?.dice : lleva}</code>
      </p>
      {medio === 'pantalla' && (
        <div>
          <button
            type="button"
            aria-pressed={conCuenta}
            disabled={actuar === null}
            onClick={() => actuar?.({ tipo: 'amplia', con: 'operacion' })}
          >
            otra operación
          </button>
          <button
            type="button"
            aria-pressed={conNegada}
            disabled={actuar === null}
            onClick={() => actuar?.({ tipo: 'amplia', con: 'clase' })}
          >
            otra clase
          </button>
        </div>
      )}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <LasManeras estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    <LaCuenta estado={estado} pieza={pieza} />
    <div className="despacho-ancho banco__desliza">
      <LaRejilla estado={estado} pieza={pieza} />
    </div>
    <LoQueSale estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
  </Dibujo>
);

export default registrarVista(mesaDelDobleDespacho, { Vista });
