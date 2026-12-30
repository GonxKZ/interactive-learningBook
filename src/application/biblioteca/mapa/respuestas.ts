/**
 * Qué obras responden a qué obras, y cuáles solo van detrás de otras.
 *
 * Lo sabe el grafo de la historia. Cada hito tiene las obras que lo documentan, y el tipo de cada vínculo entre
 * dos hitos dice qué los une:
 *
 *   - Respuestas: `problem_to_solution`, uno resolvió lo que el otro había dejado pendiente, y
 *     `historical_influence`, partió de su idea.
 *   - Sucesiones: `related_topic` entre un hito y el siguiente de su mismo asunto, por orden de años. Ir detrás
 *     no es responder: se dibujan de otra manera y nunca se cuentan como causa.
 *
 * Los demás no se dibujan. Son los que comparan lenguajes, los que unen memoria y máquina, y los `related_topic`
 * que se saltan algún hito de su asunto: se parecen en algo, y ni se respondieron ni van seguidos.
 */
import type { IdArista, IdCapitulo, IdHito, IdRecurso } from '#dominio/compartido/identificadores.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import type { Hipergrafo, Hito, TipoDeArista } from '#dominio/hipergrafo/hipergrafo.ts';

export interface Momento {
  readonly id: IdHito;
  readonly anio: number;
  readonly titulo: string;
  /** De qué trata, a grandes rasgos: «Concurrencia y modelos de memoria». */
  readonly asunto: string;
  /**
   * Las obras que lo documentan, por su posición en el catálogo: una por lo menos. Primero la publicada más
   * cerca de su año, que es la que se señala en el mapa.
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

/** Dos momentos seguidos de un mismo asunto, por su lugar en la lista. */
export type Sucesion = Omit<Respuesta, 'porQue'>;

export interface Respuestas {
  /** Del más antiguo al más reciente. */
  readonly momentos: readonly Momento[];
  readonly respuestas: readonly Respuesta[];
  readonly sucesiones: readonly Sucesion[];
}

const esIdArista = (valor: string): valor is IdArista => valor.startsWith('e-');

/** Los textos de `datos/textos/respuestas.json`, por el identificador del vínculo que cuentan. */
export function leerRespuestas(textos: Readonly<Record<string, string>>): ReadonlyMap<IdArista, string> {
  return new Map(Object.entries(textos).flatMap(([id, porQue]) => (esIdArista(id) ? [[id, porQue]] : [])));
}

export interface EntradaDeRespuestas {
  readonly hipergrafo: Hipergrafo;
  readonly plan: readonly PlanDeVolumen[];
  /**
   * Por qué responde un hito a otro, escrito para el lector, cuando el grafo solo lo tiene apuntado a medias. De
   * las demás respuestas se lee lo que dice el grafo.
   */
  readonly porQue: ReadonlyMap<IdArista, string>;
  /** La posición de una obra en el catálogo compacto, o la de su original si es una copia. */
  readonly posicionDe: (id: IdRecurso) => number | undefined;
  readonly anioDe: (posicion: number) => number;
}

const RESPONDEN: ReadonlySet<TipoDeArista> = new Set(['problem_to_solution', 'historical_influence']);

/** El hito que va detrás de cada uno en la lista de su asunto. */
function siguientes(hitos: readonly Hito[]): ReadonlyMap<IdHito, IdHito> {
  const siguiente = new Map<IdHito, IdHito>();
  const ultimos = new Map<string, IdHito>();
  for (const { id, arco } of hitos) {
    const ultimo = ultimos.get(arco);
    if (ultimo !== undefined) siguiente.set(ultimo, id);
    ultimos.set(arco, id);
  }
  return siguiente;
}

export function prepararRespuestas(entrada: EntradaDeRespuestas): Respuestas {
  const { hipergrafo, plan, porQue, posicionDe, anioDe } = entrada;
  const historia = indexarHistoria(hipergrafo);
  const cuenta = new Map(capitulosDe(plan).flatMap(({ id, hitos }) => hitos.map((hito) => [hito, id])));
  const lejania = (anio: number, obra: number): number => Math.abs(anioDe(obra) - anio);

  const momentos = historia.hitos
    .map(({ id, anio, titulo, arco, recursos }): Momento => ({
      id,
      anio,
      titulo,
      asunto: arco,
      obras: [...new Set(recursos.flatMap((recurso) => posicionDe(recurso) ?? []))].sort(
        (a, b) => lejania(anio, a) - lejania(anio, b),
      ),
      capitulo: cuenta.get(id) ?? null,
    }))
    // Uno sin ninguna obra en el catálogo no se puede ni señalar ni leer. Hay uno, y es del propio libro: sus
    // fuentes son los documentos de origen, que no se publican.
    .filter(({ obras }) => obras.length > 0);
  const lugares = new Map(momentos.map(({ id }, lugar) => [id, lugar]));
  const siguiente = siguientes(historia.hitos);
  // Un vínculo hacia atrás no cabe en un mapa en el que las curvas suben con los años.
  const haciaDelante = historia.vinculos.flatMap(({ arista, desde, hacia }) => {
    const [antes, despues] = [lugares.get(desde.id), lugares.get(hacia.id)];
    if (antes === undefined || despues === undefined || antes >= despues) return [];
    return [{ arista, desde: antes, hacia: despues, seguidos: siguiente.get(desde.id) === hacia.id }];
  });
  return {
    momentos,
    respuestas: haciaDelante.flatMap(({ arista, desde, hacia }) =>
      RESPONDEN.has(arista.tipo) ? [{ desde, hacia, porQue: porQue.get(arista.id) ?? arista.porQue }] : [],
    ),
    sucesiones: haciaDelante.flatMap(({ arista, desde, hacia, seguidos }) =>
      seguidos && arista.tipo === 'related_topic' ? [{ desde, hacia }] : [],
    ),
  };
}
