/** Un programa corto con el renglón por el que va. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte } from './comun.ts';

export interface Renglon {
  readonly id?: IdPieza;
  readonly texto: string;
  readonly marca?: Marca | undefined;
  /** Lo que se apunta al margen: el valor que acaba de dar, cuántas veces ha pasado. */
  readonly nota?: string | undefined;
}

export function Listado({
  renglones,
  actual,
  numeros = false,
  letrasDeNota = 0,
  pieza,
}: {
  readonly renglones: readonly Renglon[];
  /** Por cuál va, contando desde cero. `null` si ha acabado o no ha empezado. */
  readonly actual: number | null;
  /** Con números delante, si el texto los nombra. */
  readonly numeros?: boolean;
  /** Las letras de la nota más larga de toda la historia. Se les guarda el sitio aunque aún no haya ninguna. */
  readonly letrasDeNota?: number;
  readonly pieza: Reparte;
}) {
  const medidas: Medidas = { '--notas': letrasDeNota };
  return (
    <ol className="formas-listado" data-numeros={numeros ? '' : undefined} style={medidas}>
      {renglones.map(({ id, texto, marca, nota }, lugar) => (
        <li key={id ?? lugar}>
          <span
            className="formas-renglon"
            data-actual={lugar === actual ? '' : undefined}
            data-marca={marca}
            {...siSeToca(pieza, id)}
          >
            {numeros && <i>{lugar + 1}</i>}
            <code>{texto}</code>
            {nota !== undefined && <small data-valor>{nota}</small>}
          </span>
        </li>
      ))}
    </ol>
  );
}
