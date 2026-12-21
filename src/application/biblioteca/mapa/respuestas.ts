/**
 * Qué obras responden a qué obras.
 *
 * Lo sabe el grafo de la historia. Cada hito tiene las obras que lo documentan, y 54 vínculos cuentan, con
 * sus propias palabras, qué problema dejó un hito y qué otro lo resolvió después, o de dónde sacó este la
 * idea. Son los que se dibujan. Los otros vínculos de problema a solución del grafo unen cada hito con el
 * siguiente de su mismo asunto, por orden de años y sin explicar por qué: no se cuentan como respuestas,
 * porque ir detrás no es responder.
 */
import type { IdArista, IdCapitulo, IdHito, IdRecurso } from '#dominio/compartido/identificadores.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';

export interface Momento {
  readonly id: IdHito;
  readonly anio: number;
  readonly titulo: string;
  /**
   * Las obras que lo documentan, por su posición en el catálogo. Primero la publicada más cerca de su año:
   * es la que se señala en el mapa.
   */
  readonly obras: readonly number[];
  /** El capítulo que lo cuenta. */
  readonly capitulo: IdCapitulo | null;
}

export interface Respuesta {
  /** Los dos momentos, por su lugar en la lista. `desde` siempre va antes. */
  readonly desde: number;
  readonly hacia: number;
  /** Qué quedaba por resolver y cómo se resolvió, en una o dos frases. */
  readonly porQue: string;
}

export interface Respuestas {
  /** Del más antiguo al más reciente. */
  readonly momentos: readonly Momento[];
  readonly respuestas: readonly Respuesta[];
}

export interface EntradaDeRespuestas {
  readonly hipergrafo: Hipergrafo;
  readonly plan: readonly PlanDeVolumen[];
  /** Por qué responde un hito a otro, escrito para el lector. Una arista sin texto no es una respuesta. */
  readonly porQue: ReadonlyMap<IdArista, string>;
  /** La posición de una obra en el catálogo compacto, o la de su original si es una copia. */
  readonly posicionDe: (id: IdRecurso) => number | undefined;
  readonly anioDe: (posicion: number) => number;
}

export function prepararRespuestas(entrada: EntradaDeRespuestas): Respuestas {
  const { hipergrafo, plan, porQue, posicionDe, anioDe } = entrada;
  const historia = indexarHistoria(hipergrafo);
  const cuenta = new Map(capitulosDe(plan).flatMap(({ id, hitos }) => hitos.map((hito) => [hito, id])));
  const lejania = (anio: number, obra: number): number => Math.abs(anioDe(obra) - anio);

  const momentos = historia.hitos.map(({ id, anio, titulo, recursos }): Momento => ({
    id,
    anio,
    titulo,
    obras: [...new Set(recursos.flatMap((recurso) => posicionDe(recurso) ?? []))].sort(
      (a, b) => lejania(anio, a) - lejania(anio, b),
    ),
    capitulo: cuenta.get(id) ?? null,
  }));
  return {
    momentos,
    respuestas: historia.vinculos.flatMap(({ arista, desde, hacia }) => {
      const suyo = porQue.get(arista.id);
      const antes = historia.posicion(desde.id);
      const despues = historia.posicion(hacia.id);
      return suyo === undefined || antes >= despues ? [] : [{ desde: antes, hacia: despues, porQue: suyo }];
    }),
  };
}
