/**
 * A un lado, la historia, con una columna por transacción y una raya entre cada dos pasos que chocan. Al otro, el grafo,
 * con un círculo por transacción. Los pasos que faltan están ya en su columna, en tinta suave.
 */
import type { CSSProperties } from 'react';
import {
  choquesDe,
  cicloDe,
  escribirPaso,
  flechasDe,
  leerHistoria,
  TOPES,
} from '#dominio/instrumentos/ins-grafo-de-dependencias/historia.ts';
import { mesaDelGrafo } from '#dominio/instrumentos/ins-grafo-de-dependencias/instrumento.ts';
import { examinar } from '#dominio/instrumentos/ins-grafo-de-dependencias/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { flecha, punta, RADIO, sitioDe } from './grafo.ts';

type Props = PropsDeVista<typeof mesaDelGrafo>;
type Medidas = CSSProperties & Readonly<Record<'--columnas' | '--renglones', number>>;

function Historia({ estado, pieza, relacion }: Props) {
  const { cuantas, historia, quedan } = estado;
  const total = historia.length + quedan.length;
  // Donde acaba lo escrito, en partes de una columna. Con cuatro van más juntas.
  const borde = cuantas > 3 ? 0.42 : 0.36;
  return (
    <div className="dependencias__historia" {...pieza('historia')}>
      {Array.from({ length: cuantas }, (_, cual) => (
        <span
          key={cual}
          className="dependencias__cabeza"
          style={{ gridArea: `1 / ${cual + 1}` }}
          aria-hidden="true"
        >
          {cual + 1}
        </span>
      ))}
      <svg
        viewBox={`0 0 ${cuantas} ${total}`}
        preserveAspectRatio="none"
        className="dependencias__choques"
        aria-hidden="true"
      >
        {choquesDe(historia).map(({ antes, despues }) => {
          const [uno, otro] = [historia[antes], historia[despues]];
          if (uno === undefined || otro === undefined) return null;
          const lado = Math.sign(otro.tx - uno.tx);
          return (
            <path
              key={`${antes}-${despues}`}
              d={`M${uno.tx - 0.5 + borde * lado} ${antes + 0.5}L${otro.tx - 0.5 - borde * lado} ${despues + 0.5}`}
              {...relacion(`historia/${antes + 1}`, `historia/${despues + 1}`)}
            />
          );
        })}
      </svg>
      {historia.map((paso, lugar) => (
        <b
          key={lugar}
          className="dependencias__paso"
          style={{ gridArea: `${lugar + 2} / ${paso.tx}` }}
          data-ultimo={lugar === historia.length - 1 ? '' : undefined}
          {...pieza(`historia/${lugar + 1}`)}
        >
          <span data-valor>{escribirPaso(paso)}</span>
        </b>
      ))}
      {quedan.map((paso, cual) => {
        const delante = quedan.slice(0, cual).filter(({ tx }) => tx === paso.tx).length;
        return (
          <span
            key={`${paso.tx}-${delante}`}
            className="dependencias__falta"
            style={{ gridArea: `${historia.length + delante + 2} / ${paso.tx}` }}
            aria-hidden="true"
          >
            {escribirPaso(paso)}
          </span>
        );
      })}
    </div>
  );
}

function Grafo({ estado, pieza, relacion }: Props) {
  const { cuantas, historia } = estado;
  const ciclo = cicloDe(cuantas, historia) ?? [];
  const enElCiclo = (de: number, a: number): boolean =>
    ciclo.some((tx, lugar) => tx === de && ciclo[lugar + 1] === a);
  return (
    <svg viewBox="0 0 100 100" className="dependencias__grafo">
      {[...flechasDe(historia)].flatMap(([de, suyas]) =>
        [...suyas].map((a) => (
          <path
            key={`${de}-${a}`}
            d={`${flecha(cuantas, de, a)}${punta(cuantas, de, a)}`}
            data-ciclo={enElCiclo(de, a) ? '' : undefined}
            {...relacion(`t${de}`, `t${a}`)}
          />
        )),
      )}
      {Array.from({ length: cuantas }, (_, cual) => {
        const tx = cual + 1;
        const [x, y] = sitioDe(cuantas, tx);
        return (
          <g
            key={tx}
            data-acabada={estado.quedan.some((paso) => paso.tx === tx) ? undefined : ''}
            data-ciclo={ciclo.includes(tx) ? '' : undefined}
            {...pieza(`t${tx}`)}
          >
            <circle cx={x} cy={y} r={RADIO} />
            <text x={x} y={y} dy="0.35em">
              {tx}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Vista(props: Props) {
  const { estado, pieza } = props;
  const { cuantas, historia, quedan } = estado;
  const medidas: Medidas = { '--columnas': cuantas, '--renglones': historia.length + quedan.length };
  const orden = examinar(estado, 'orden');
  return (
    <div className="dependencias" style={medidas}>
      <div className="dependencias__hoja banco__desliza">
        <Historia {...props} />
      </div>
      <Grafo {...props} />
      <p className="dependencias__orden" {...pieza('orden')}>
        Orden en serie, <b data-valor>{orden?.valor}</b>
      </p>
    </div>
  );
}

export default registrarVista(mesaDelGrafo, {
  Vista,
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'texto',
      id: 'pasos',
      rotulo: 'Los pasos',
      ayuda: `Con «r» lee y con «w» escribe. Hasta ${TOPES.pasos} pasos de ${TOPES.transacciones} transacciones.`,
      renglones: 2,
      leer: ({ pasos }) => pasos.map(escribirPaso).join(' '),
      poner: (_, escrita) => {
        const pasos = leerHistoria(escrita);
        return pasos === null
          ? {
              error: `Escribe de uno a ${TOPES.pasos} pasos como «r1(A)», con transacciones del 1 al ${TOPES.transacciones} y una letra para el dato.`,
            }
          : { pasos };
      },
    },
  ],
});
