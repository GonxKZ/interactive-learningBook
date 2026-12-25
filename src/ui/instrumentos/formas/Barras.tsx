/** Cantidades que se comparan a ojo, cada una con su número escrito. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte } from './comun.ts';

export interface Barra {
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly mide: number;
  /** Cómo se lee, con su unidad: «12 ns». */
  readonly escrito: string;
  readonly marca?: Marca | undefined;
}

export function Barras({
  barras,
  tope,
  escritos,
  pieza,
}: {
  readonly barras: readonly Barra[];
  /** Lo que mide la barra más larga de toda la historia. Todas empiezan en cero. */
  readonly tope: number;
  /** Las letras del número más largo que se llega a escribir. */
  readonly escritos: number;
  readonly pieza: Reparte;
}) {
  const medidas: Medidas = { '--escritos': escritos };
  return (
    <div className="formas-barras" style={medidas}>
      {barras.map(({ id, nombre, mide, escrito, marca }) => {
        const suya: Medidas = { '--mide': tope > 0 ? Math.min(1, Math.max(0, mide / tope)) : 0 };
        return (
          <span key={id ?? nombre} className="formas-barra" {...siSeToca(pieza, id)}>
            <span className="formas-barra__nombre">{nombre}</span>
            <span className="formas-barra__via">
              <i className="formas-caja" data-marca={marca} style={suya} />
              <b data-valor>{escrito}</b>
            </span>
          </span>
        );
      })}
    </div>
  );
}
