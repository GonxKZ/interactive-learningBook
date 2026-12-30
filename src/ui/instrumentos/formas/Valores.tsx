/** Nombres con su valor, como en el índice de un libro: las variables, los registros, las cuentas de una carrera. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte } from './comun.ts';

export interface Valor {
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly valor: string;
  readonly marca?: Marca | undefined;
}

export function Valores({
  valores,
  letras,
  pieza,
}: {
  readonly valores: readonly Valor[];
  /** Las que suman el nombre más largo y el valor más largo de toda la historia. Dicen cuándo caben dos por renglón. */
  readonly letras: number;
  readonly pieza: Reparte;
}) {
  const medidas: Medidas = { '--letras': letras };
  return (
    <div className="formas-valores" style={medidas}>
      {valores.map(({ id, nombre, valor, marca }) => (
        <span key={id ?? nombre} className="formas-valor" data-marca={marca} {...siSeToca(pieza, id)}>
          <span>{nombre}</span>
          <i aria-hidden />
          <b data-valor>{valor}</b>
        </span>
      ))}
    </div>
  );
}
