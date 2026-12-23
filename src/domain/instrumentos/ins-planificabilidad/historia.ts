/** Lo ocurrido, contado por trabajos y por ratos seguidos de procesador en vez de paso a paso. */
import { elegida, plazoDe, type Estado, type Tramo } from './simulacion.ts';

/** Un rato seguido de procesador para un mismo trabajo, aunque entretanto hayan llegado otros. */
export interface Rato {
  readonly tarea: number;
  readonly llego: number;
  readonly desde: number;
  readonly hasta: number;
  readonly tramos: readonly Tramo[];
}

export function ratosDe({ diario }: Pick<Estado, 'diario'>): readonly Rato[] {
  const ratos: Rato[] = [];
  for (const tramo of diario) {
    const previo = ratos.at(-1);
    const { tarea, llego, desde, hasta } = tramo;
    if (previo?.tarea === tarea && previo.llego === llego && previo.hasta === desde) {
      ratos.splice(-1, 1, { ...previo, hasta, tramos: [...previo.tramos, tramo] });
    } else {
      ratos.push({ tarea, llego, desde, hasta, tramos: [tramo] });
    }
  }
  return ratos;
}

/** Un trabajo de una tarea, el que tiene entre manos o uno de los de antes. */
export interface Trabajo {
  readonly tarea: number;
  /** El primero es el 1. */
  readonly numero: number;
  readonly llego: number;
  readonly plazo: number;
  readonly como: 'pendiente' | 'acabado' | 'vencido';
  /** Hasta cuándo quiso el procesador: cuando acabó, cuando venció o ahora. */
  readonly hasta: number;
  /** Lo que le falta, o lo que se tiró. */
  readonly falta: number;
}

/** Los trabajos de una tarea que han llegado hasta ahora, del primero al último. */
export function trabajosDe({ tareas, cerrados, ahora }: Estado, tarea: number): readonly Trabajo[] {
  const viva = tareas[tarea];
  if (viva === undefined) return [];
  const numero = (llego: number): number => llego / viva.periodo + 1;
  const pasados = cerrados
    .filter((cerrado) => cerrado.tarea === tarea)
    .map(({ llego, plazo, acabo, faltaba }): Trabajo => ({
      tarea,
      numero: numero(llego),
      llego,
      plazo,
      como: acabo === null ? 'vencido' : 'acabado',
      hasta: acabo ?? plazo,
      falta: faltaba,
    }));
  if (pasados.at(-1)?.llego === viva.llego) return pasados;
  const { llego, queda } = viva;
  return [
    ...pasados,
    {
      tarea,
      numero: numero(llego),
      llego,
      plazo: plazoDe(viva),
      como: 'pendiente',
      hasta: ahora,
      falta: queda,
    },
  ];
}

export interface Quite {
  readonly rato: Rato;
  /** Los milisegundos de ese rato que el trabajo se pasó esperando. */
  readonly ms: number;
}

/** Los ratos de otras que un trabajo tuvo que esperar, con lo que le costó cada uno. */
export const quitesDe = (estado: Estado, { tarea, plazo }: Trabajo): readonly Quite[] =>
  ratosDe(estado).flatMap((rato) => {
    const ms = rato.tramos
      .filter(({ esperaban }) => esperaban.some((otra) => otra.tarea === tarea && otra.plazo === plazo))
      .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);
    return ms === 0 ? [] : [{ rato, ms }];
  });

/** Por qué dejó de correr. `null` si sigue. */
export type Final = 'acaba' | 'vence' | { readonly seLoQuita: number } | null;

export function finalDe(estado: Estado, { tarea, llego, hasta }: Rato): Final {
  const cerrado = estado.cerrados.find((uno) => uno.tarea === tarea && uno.llego === llego);
  if (cerrado?.acabo === hasta) return 'acaba';
  if (cerrado?.plazo === hasta) return 'vence';
  const detras = estado.diario.find(({ desde }) => desde === hasta)?.tarea ?? elegida(estado);
  return detras === null || detras === tarea ? null : { seLoQuita: detras };
}
