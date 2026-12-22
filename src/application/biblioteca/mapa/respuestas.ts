/**
 * Qué obras responden a qué obras, y cuáles solo van detrás de otras.
 *
 * Lo sabe el grafo de la historia. Cada hito tiene las obras que lo documentan, y entre los hitos hay dos
 * clases de vínculos que el grafo guarda con el mismo tipo, `problem_to_solution`:
 *
 *   - Respuestas. 54 vínculos cuentan, con sus propias palabras, qué problema dejó un hito y qué otro lo
 *     resolvió después, o de dónde sacó este la idea.
 *   - Sucesiones. Otros 158 unen cada hito con el siguiente de su mismo asunto, por orden de años. Su texto
 *     lo compuso un programa pegando el límite de uno con el mecanismo del otro. Ir detrás no es responder:
 *     se dibujan de otra manera y nunca se cuentan como causa.
 */
import type { IdArista, IdCapitulo, IdHito, IdRecurso } from '#dominio/compartido/identificadores.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import { componer } from '#dominio/hipergrafo/textos.ts';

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
  // Un vínculo hacia atrás no cabe en un mapa en el que las curvas suben con los años.
  const haciaDelante = historia.vinculos.flatMap(({ arista, desde, hacia }) => {
    const [antes, despues] = [lugares.get(desde.id), lugares.get(hacia.id)];
    if (antes === undefined || despues === undefined || antes >= despues) return [];
    const compuesto = arista.porQue === componer(desde.arco, desde.nuevoLimite, hacia.mecanismo);
    return [{ arista, compuesto, desde: antes, hacia: despues }];
  });
  return {
    momentos,
    respuestas: haciaDelante.flatMap(({ arista, compuesto, desde, hacia }) => {
      const suyo = porQue.get(arista.id);
      return suyo === undefined || compuesto ? [] : [{ desde, hacia, porQue: suyo }];
    }),
    sucesiones: haciaDelante.flatMap(({ compuesto, desde, hacia }) => (compuesto ? [{ desde, hacia }] : [])),
  };
}
