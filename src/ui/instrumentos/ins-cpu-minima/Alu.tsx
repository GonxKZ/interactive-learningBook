/** La ALU por dentro: ocho cifras iguales en fila, y el acarreo que pasa de cada una a la siguiente. */
import type { Cifra } from '#dominio/instrumentos/ins-cpu-minima/alu.ts';
import type { AtributosDePieza } from '../../laboratorio/vista.ts';

export const ANCHO_DE_LA_ALU = 290;
export const ALTO_DE_LA_ALU = 178;
const [PASO, ANCHO, ARRIBA, ALTO] = [36, 27, 78, 34];

interface Props {
  readonly cifras: readonly Cifra[];
  readonly acumulador: number;
  readonly dato: number;
  readonly resultado: number;
  readonly pieza: (id: string) => AtributosDePieza;
  readonly alAbrir: (id: string) => void;
}

/** La de las unidades va a la derecha, como al escribir. */
const izquierda = (lugar: number): number => 5 + (7 - lugar) * PASO;

export function Alu({ cifras, acumulador, dato, resultado, pieza, alAbrir }: Props) {
  return (
    <svg
      className="puertas__dibujo cpu__dentro-de-la-alu"
      viewBox={`0 0 ${ANCHO_DE_LA_ALU} ${ALTO_DE_LA_ALU}`}
    >
      <text className="cpu__fila" x={3} y={9}>
        acumulador <tspan>{acumulador}</tspan>
      </text>
      <text className="cpu__fila" x={3} y={41}>
        dato <tspan>{dato}</tspan>
      </text>
      <text className="cpu__fila" x={3} y={ALTO_DE_LA_ALU - 9}>
        sale <tspan>{resultado}</tspan>
      </text>
      {cifras.map(({ entran, acarreo, sale }, lugar) => {
        const x = izquierda(lugar);
        const centro = x + ANCHO / 2;
        const id = `alu/cifra-${lugar}`;
        const siguiente = cifras[lugar + 1];
        return (
          <g key={lugar}>
            <path className="cpu__patilla" d={`M${centro - 7} 30V${ARRIBA}M${centro + 7} 62V${ARRIBA}`} />
            <path className="cpu__patilla" d={`M${centro} ${ARRIBA + ALTO}V${ARRIBA + ALTO + 14}`} />
            {siguiente !== undefined && (
              <path
                className="cpu__acarreo"
                data-lleva={acarreo === 1 ? '' : undefined}
                d={`M${x} ${ARRIBA + ALTO / 2}H${x - PASO + ANCHO}`}
              />
            )}
            <text className="cpu__cifra" data-uno={entran.a === 1 ? '' : undefined} x={centro - 7} y={24}>
              {entran.a}
            </text>
            <text className="cpu__cifra" data-uno={entran.b === 1 ? '' : undefined} x={centro + 7} y={56}>
              {entran.b}
            </text>
            <g
              className="cpu__sumador"
              data-caja={id}
              transform={`translate(${x} ${ARRIBA})`}
              onClick={(evento) => {
                evento.preventDefault();
                alAbrir(id);
              }}
              {...pieza(id)}
            >
              <path className="puertas__canto" d={`M0 0H${ANCHO}V${ALTO}H0Z`} />
              <path className="puertas__cartulina" d={`M0 0H${ANCHO}V${ALTO}H0Z`} />
              <text className="cpu__valor" x={ANCHO / 2} y={ALTO / 2} data-valor>
                {sale}
              </text>
            </g>
            <text className="cpu__peso" x={centro} y={ARRIBA + ALTO + 24}>
              {2 ** lugar}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
