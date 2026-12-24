/** Cosas unas encima de otras: los marcos de una pila, las tareas de una cola. Se le guarda el sitio a las que faltan. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte } from './comun.ts';

export interface Caja {
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly valor?: string | undefined;
  readonly marca?: Marca | undefined;
}

export function Pila({
  cajas,
  sitio,
  crece = 'arriba',
  pieza,
}: {
  /** De la primera que entró a la última. */
  readonly cajas: readonly Caja[];
  /** Cuántas llega a haber en toda la historia. */
  readonly sitio: number;
  /** Hacia dónde se pone la siguiente. La pila de un proceso crece hacia abajo. */
  readonly crece?: 'arriba' | 'abajo';
  readonly pieza: Reparte;
}) {
  const medidas: Medidas = { '--sitio': Math.max(sitio, cajas.length) };
  return (
    <div className="formas-pila" data-crece={crece} style={medidas}>
      {cajas.map(({ id, nombre, valor, marca }, lugar) => (
        <span key={id ?? lugar} className="formas-caja" data-marca={marca} {...siSeToca(pieza, id)}>
          <span>{nombre}</span>
          {valor !== undefined && <b data-valor>{valor}</b>}
        </span>
      ))}
      {Array.from({ length: Math.max(0, sitio - cajas.length) }, (_, hueco) => (
        <i key={`hueco-${hueco}`} className="formas-caja" data-marca="vacia" />
      ))}
    </div>
  );
}
