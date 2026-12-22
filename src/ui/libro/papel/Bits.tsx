/**
 * Una tira de bits, como un registro impreso: el 1 va entintado y el 0, en papel. Cada casilla es una pieza y dice
 * cuánto vale en su sitio. Si no cabe en un renglón, se dobla entre dos grupos, y un grupo muy largo, de ocho en ocho.
 * Ninguna casilla baja de 24 px: se tocan con el dedo.
 */
import type { MouseEvent } from 'react';
import type { AtributosDePieza } from '#ui/laboratorio/vista.ts';
import { formaDe, partir } from './bits.ts';
import type { Bit, GrupoDeBits } from './bits.ts';

interface Props {
  readonly grupos: readonly GrupoDeBits[];
  readonly pieza: (id: string) => AtributosDePieza;
}

interface PropsDeCasilla extends Pick<Props, 'pieza'> {
  readonly bit: Bit;
  readonly conPeso: boolean;
}

function Casilla({ bit, pieza, conPeso }: PropsDeCasilla) {
  const { id, valor, peso, alTocar } = bit;
  const suya = pieza(id);
  const nombre = suya['aria-label'];
  return (
    <span
      className="bits__bit"
      data-bit={valor ?? 'vacio'}
      {...suya}
      aria-label={nombre === undefined || peso === null ? nombre : `${nombre}. En este sitio vale ${peso}`}
      onClick={
        alTocar
          ? (evento: MouseEvent) => {
              // El toque es para cambiarlo: que no abra además su nota.
              evento.preventDefault();
              alTocar();
            }
          : undefined
      }
    >
      <b data-valor>{valor ?? '·'}</b>
      {conPeso && peso !== null && (
        <span className="bits__peso" aria-hidden="true">
          {peso}
        </span>
      )}
    </span>
  );
}

export function Bits({ grupos, pieza }: Props) {
  const forma = formaDe(grupos);
  return (
    <div className="bits" data-forma={forma}>
      <div className="bits__grupos">
        {grupos.map(({ id, nombre, bits, pie }, lugar) => (
          <div key={id ?? lugar} className="bits__grupo" {...(id === null ? {} : pieza(id))}>
            {nombre !== null && <span className="bits__nombre">{nombre}</span>}
            <span className="bits__filas">
              {partir(bits, 8).map((octeto) => (
                <span key={octeto[0]?.id} className="bits__octeto">
                  {/* En una corta va debajo de cada casilla, y en un byte suelto lo dice su nombre. */}
                  {forma === 'larga' && bits.length > 8 && (
                    <span className="bits__desde" aria-hidden="true">
                      {octeto[0]?.peso}
                    </span>
                  )}
                  <span className="bits__fila">
                    {partir(octeto, 4).map((cuarteto) => (
                      <span key={cuarteto[0]?.id} className="bits__cuarteto">
                        {cuarteto.map((bit) => (
                          <Casilla key={bit.id} bit={bit} pieza={pieza} conPeso={forma === 'corta'} />
                        ))}
                      </span>
                    ))}
                  </span>
                </span>
              ))}
            </span>
            {pie !== undefined && <span className="bits__pie">{pie}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
