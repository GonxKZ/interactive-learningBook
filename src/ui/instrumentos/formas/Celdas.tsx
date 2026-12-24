/** Una fila de casillas: un array, unos registros, una línea de caché, una cola. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte } from './comun.ts';

export interface Celda {
  /** Sin él, la casilla no se toca. */
  readonly id?: IdPieza;
  /** Lo que tiene dentro. Vacío, no hay nada. */
  readonly texto: string;
  readonly marca?: Marca | undefined;
  /** Lo que lleva escrito debajo: su índice, su dirección. */
  readonly debajo?: string | undefined;
}

/** Un nombre que apunta a una casilla: `i`, `medio`, «cabeza». */
export interface Senal {
  readonly id?: IdPieza;
  readonly texto: string;
  /** A qué casilla apunta, contando desde cero. Si no es ninguna, no se dibuja. */
  readonly en: number;
}

export interface PropsDeCeldas {
  readonly celdas: readonly Celda[];
  /** Las letras que caben en cada casilla. Tiene que ser el mismo número en toda la historia. */
  readonly cifras: number;
  readonly senales?: readonly Senal[];
  /** Cuántas señales pueden coincidir en una casilla. Se les guarda el sitio desde el principio. */
  readonly senalesALaVez?: number;
  /** Cuántas casillas van en cada renglón si caben. Si no, la mitad, y si tampoco, la cuarta parte. */
  readonly porFila?: number;
  readonly pieza: Reparte;
}

export function Celdas({ celdas, cifras, senales = [], senalesALaVez, porFila, pieza }: PropsDeCeldas) {
  const fila = Math.max(1, porFila ?? celdas.length);
  const huecos = senalesALaVez ?? (senales.length > 0 ? 1 : 0);
  const medidas: Medidas = {
    '--cifras': cifras,
    '--fila': fila,
    '--media': Math.ceil(fila / 2),
    '--cuarto': Math.ceil(fila / 4),
    '--senales': huecos,
  };
  return (
    <div className="formas-celdas" style={medidas}>
      {celdas.map(({ id, texto, marca, debajo }, lugar) => (
        <span key={id ?? lugar} className="formas-celdas__columna">
          <span className="formas-celda" {...siSeToca(pieza, id)}>
            <b className="formas-caja" data-marca={marca ?? (texto === '' ? 'vacia' : undefined)} data-valor>
              {texto === '' ? '\u00a0' : texto}
            </b>
            {debajo !== undefined && <small>{debajo}</small>}
          </span>
          {huecos > 0 && (
            <span className="formas-senales">
              {senales
                .filter(({ en }) => en === lugar)
                .map((senal) => (
                  <span key={senal.id ?? senal.texto} className="formas-senal" {...siSeToca(pieza, senal.id)}>
                    {senal.texto}
                  </span>
                ))}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
