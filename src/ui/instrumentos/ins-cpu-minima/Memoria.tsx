/** La memoria: un fichero con dieciséis tarjetas. En cada una, su dirección, su número y la orden que se lee en él. */
import { codigoDe, desensamblar, ordenDe } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Maquina } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { AtributosDePieza } from '../../laboratorio/vista.ts';
import type { Medidas } from '../ins-mesa-de-puertas/medidas.ts';
import { FICHERO, tarjeta } from './placa.ts';

interface Props {
  readonly maquina: Maquina;
  /** La que ve la memoria ahora mismo. */
  readonly mirada: number | null;
  readonly pieza: (id: string) => AtributosDePieza;
  readonly alTocar: ((celda: number) => void) | null;
  readonly abierta: string | null;
  /** Sin unidad de control, el contador no señala nada que importe. */
  readonly aMano: boolean;
}

/** La caja del fichero. Va debajo de los cables, que entran en ella por detrás de las tarjetas. */
export const Fichero = () => (
  <rect
    className="cpu__fichero"
    x={FICHERO.x}
    y={FICHERO.y}
    width={FICHERO.ancho}
    height={FICHERO.alto}
    rx={4}
  />
);

const largo = (texto: string): { readonly style: Medidas } => ({ style: { '--largo': texto.length } });

export function Memoria({ maquina, mirada, pieza, alTocar, abierta, aMano }: Props) {
  return (
    <g {...pieza('memoria')} className="cpu__memoria">
      <rect
        className="puertas__alrededor"
        x={FICHERO.x}
        y={FICHERO.y}
        width={FICHERO.ancho}
        height={FICHERO.alto}
        rx={4}
      />
      {maquina.memoria.map((numero, celda) => {
        const { x, y, ancho, alto } = tarjeta(celda);
        const id = `memoria/celda-${celda}`;
        const sigue = !aMano && maquina.contador === celda && maquina.fase !== 'parada';
        // Un 5 también se lee «HALT», pero solo importa cuando le toca el turno.
        const seLee = (codigoDe(numero) > 0 && ordenDe(numero) !== null) || sigue;
        const orden = ordenDe(numero) === null ? 'no es orden' : desensamblar(numero);
        return (
          <g
            key={celda}
            className="cpu__tarjeta"
            data-caja={id}
            data-sigue={sigue ? '' : undefined}
            data-mirada={mirada === celda ? '' : undefined}
            data-abierta={abierta === id ? '' : undefined}
            transform={`translate(${x} ${y})`}
            onClick={(evento) => {
              if (alTocar === null) return;
              evento.preventDefault();
              alTocar(celda);
            }}
            {...pieza(id)}
          >
            <path className="puertas__canto" d={`M0 0H${ancho}V${alto}H0Z`} />
            <path className="puertas__cartulina" d={`M0 0H${ancho}V${alto}H0Z`} />
            {sigue && <path className="cpu__marca" d="M0 0H15L0 15Z" />}
            <text className="cpu__direccion" x={sigue ? 15 : 5} y={10.5}>
              {celda}
            </text>
            <text className="cpu__numero" x={ancho - 5} y={10.5} data-valor>
              {numero}
            </text>
            {seLee && (
              <text className="cpu__orden" x={5} y={25.5} {...largo(orden)}>
                {orden}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
