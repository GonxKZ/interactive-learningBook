/**
 * Cada trozo de la tabla es una barra que cruza las filas de todas las copias que lo ven. En la fila de una copia
 * están así las tres cuentas: la residente cuenta entera cada barra que pasa por ella, la proporcional es la tinta
 * que le toca, y la única, lo que no sale de su fila.
 */
import { useRef } from 'react';
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeQueNumeroMirar } from '#dominio/instrumentos/ins-que-numero-mirar/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-que-numero-mirar/motor.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { acciones, ajustes } from './ajustes.ts';
import {
  anchoDeLoSuyo,
  barrasDe,
  cuentasJuntas,
  enMib,
  escribirCopias,
  soloNumero,
  topeDelGrupo,
  tramosDeLaBarra,
  tramosDeLaMaquina,
  tramosDelGrupo,
} from './geometria.ts';
import type { Barra, Tramo } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeQueNumeroMirar>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;
const puesto = (si: boolean): '' | undefined => (si ? '' : undefined);

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDeQueNumeroMirar.motor.examinar(estado, id)?.valor ?? '';

// — La máquina y el grupo —————————————————————————————————————————————————————————————————————————

function Regla({ tramos }: { readonly tramos: readonly Tramo[] }) {
  return (
    <span className="numero-regla" aria-hidden>
      {tramos.map(({ que, parte }) => (
        <span key={que} data-que={que} style={medidas({ inlineSize: `${parte * 100}%` })} />
      ))}
    </span>
  );
}

function Grupo({ estado, pieza }: DeEstado) {
  return (
    <>
      <p className="numero-titulo">
        <b>El grupo</b> <span data-valor>{valorDe(estado, 'grupo')}</span>
      </p>
      <Regla tramos={tramosDelGrupo(estado)} />
      <p className="numero-leyenda">
        <span data-que="tabla">tabla</span>
        <span data-que="propia">de una copia</span>
        <span data-que="archivos" {...pieza('archivos')}>
          archivos <b data-valor>{valorDe(estado, 'archivos')}</b>
        </span>
        <span className="numero-tope">{enMib(topeDelGrupo(estado))}</span>
      </p>
    </>
  );
}

// — Las copias y la tabla —————————————————————————————————————————————————————————————————————————

/** Lo que una copia ve de la barra, y la tinta que le toca: en la primera fila y en la última se deja un margen. */
const MARGEN = 3;

/**
 * Las barras van en un SVG porque una puede pasar por detrás de otra. Así la que tiene un hueco solo responde donde
 * se ve, y en el hueco responde la copia que se hizo quien escribió.
 */
function BarraDibujada({ barra, pieza }: { readonly barra: Barra; readonly pieza: Props['pieza'] }) {
  const { id, columna, desde, filas, cuantas } = barra;
  const tramos = tramosDeLaBarra(barra);
  return (
    <g
      className="numero-barra"
      data-unica={puesto(cuantas === 1)}
      style={medidas({ '--columna': columna, '--parte': 1 / cuantas })}
      {...pieza(id)}
    >
      {tramos.length > 1 && (
        <rect className="numero-hilo" style={medidas({ '--desde': desde, '--filas': filas.length })} />
      )}
      {tramos.map((tramo) => (
        <g key={tramo.desde} style={medidas({ '--desde': tramo.desde, '--filas': tramo.cuantas })}>
          <rect className="numero-toca" />
          <rect className="numero-trozo" />
          {Array.from({ length: tramo.cuantas }, (_, n) => (
            <rect
              key={n}
              className="numero-parte"
              style={medidas({
                '--fila-suya': tramo.desde + n,
                '--arriba': `${n === 0 ? MARGEN : 0}px`,
                '--abajo': `${n === tramo.cuantas - 1 ? MARGEN : 0}px`,
              })}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

/** Con más copias de las que caben se ven las últimas. Mueve su ventana, y la página no. */
function useLasUltimas(cuantas: number) {
  const ventana = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    if (caja !== null) caja.scrollTop = caja.scrollHeight;
  }, [cuantas]);
  return ventana;
}

function Copias({ estado, pieza }: DeEstado) {
  const { procesos, partes } = estado;
  const ventana = useLasUltimas(procesos.length);
  return (
    <div
      className="numero-ventana banco__desliza"
      ref={ventana}
      role="group"
      tabIndex={0}
      aria-label="Las copias y los trozos de la tabla que ve cada una"
    >
      <div className="numero-copias" style={medidas({ '--copias': procesos.length })}>
        <p className="numero-cabeza" aria-hidden>
          <span>copia</span>
          <span />
          {Array.from({ length: partes }, (_, parte) => (
            <i key={parte}>{parte + 1}</i>
          ))}
        </p>
        <div className="numero-filas">
          {procesos.map(({ n }, fila) => (
            <div
              key={n}
              className="numero-copia"
              style={medidas({ gridRow: fila + 1 })}
              {...pieza(`proceso-${n}`)}
            >
              <b>{n}</b>
              <span className="numero-suya" />
            </div>
          ))}
          {procesos.length > 0 && (
            <svg className="numero-tabla">
              {barrasDe(estado).map((barra) => (
                <BarraDibujada key={barra.id} barra={barra} pieza={pieza} />
              ))}
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

const CUENTAS = [
  ['residente', 'residente'],
  ['proporcional', 'proporcional'],
  ['unica', 'única'],
] as const;

/** Las tres cuentas, con una columna por cada grupo de copias que tiene los mismos números. */
function Cuentas({ estado }: Pick<DeEstado, 'estado'>) {
  const juntas = cuentasJuntas(estado);
  return (
    <div
      className="numero-cuentas banco__desliza"
      role="group"
      tabIndex={0}
      aria-label="Las tres cuentas de cada copia"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">copia</th>
            {juntas.map(({ copias }) => (
              <th key={copias.join(' ')} scope="col">
                {escribirCopias(copias)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CUENTAS.map(([cual, nombre]) => (
            <tr key={cual}>
              <th scope="row" data-cual={cual}>
                {nombre}
              </th>
              {juntas.map(({ copias, cuentas }) => (
                <td key={copias.join(' ')}>{soloNumero(cuentas[cual])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// — Las preguntas —————————————————————————————————————————————————————————————————————————————————

const PREGUNTAS = [
  ['cerrar', 'unica'],
  ['entre-todas', 'proporcional'],
  ['otra-mas', 'unica'],
  ['cuantas-caben', null],
] as const;

function Preguntas({ estado, pieza }: DeEstado) {
  return (
    <div className="numero-preguntas" {...pieza('preguntas')}>
      {PREGUNTAS.map(([cual, cuenta]) => {
        const ficha = mesaDeQueNumeroMirar.motor.examinar(estado, `pregunta-${cual}`);
        return ficha === null ? null : (
          <p key={cual} {...pieza(ficha.id)}>
            <span>{ficha.nombre}</span>{' '}
            <b data-valor data-cual={cuenta ?? undefined}>
              {ficha.valor}
            </b>
          </p>
        );
      })}
    </div>
  );
}

// — La lámina —————————————————————————————————————————————————————————————————————————————————————

/** La pregunta que se toca o se señala, para encender en el dibujo lo que la contesta. */
const laPregunta = (pieza: Props['pieza']): string | undefined =>
  PREGUNTAS.map(([cual]) => cual).find((cual) => {
    const suyos = pieza(`pregunta-${cual}`);
    return suyos['data-elegida'] !== undefined || suyos['data-senalada'] !== undefined;
  });

function Vista({ estado, pieza, medio }: Props) {
  return (
    <div
      className="numero"
      data-medio={medio}
      data-pregunta={laPregunta(pieza)}
      style={medidas({ '--partes': estado.partes, '--suya': anchoDeLoSuyo(estado) })}
    >
      <div className="numero-maquina" {...pieza('maquina')}>
        <p className="numero-titulo">
          <b>La máquina</b> <span data-valor>{valorDe(estado, 'maquina')}</span>
        </p>
        <Regla tramos={tramosDeLaMaquina(estado)} />
        <div className="numero-grupo" {...pieza('grupo')}>
          <Grupo estado={estado} pieza={pieza} />
          <div className="numero-medio">
            <Copias estado={estado} pieza={pieza} />
            <Cuentas estado={estado} />
          </div>
        </div>
      </div>
      <Preguntas estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeQueNumeroMirar, { Vista, viajes, ajustes, acciones });
