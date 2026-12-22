/**
 * Reúne los textos del grafo que verá el lector, con los nombres de campo del original
 * (GRAFO_RELACIONAL_Y_CRONOLOGIA.json).
 *
 * Solo comprueba la forma de lo que la ortografía necesita. El grafo entero lo valida la biblioteca al
 * abrir la instantánea.
 */
import { z } from 'zod';
import { leerConEsquema } from './esquema.ts';

/** Campos con texto en español de cada clase de elemento. Los demás son enumeraciones o datos. */
export const CAMPOS_DE_TEXTO = {
  folders: ['title', 'description'],
  milestones: [
    'title',
    'era',
    'evolutionary_arc',
    'previous_problem',
    'mechanism_or_pattern',
    'what_it_solved',
    'new_limit_or_cost',
  ],
  edges: ['rationale'],
  hyperedges: ['title', 'theme'],
  reading_tracks: ['title', 'level', 'description'],
} as const;

const texto = z.string();

const GrafoOriginal = z.object({
  folders: z.array(z.object({ id: texto, title: texto, description: texto })),
  milestones: z.array(
    z.object({
      id: texto,
      title: texto,
      era: texto,
      evolutionary_arc: texto,
      previous_problem: texto,
      mechanism_or_pattern: texto,
      what_it_solved: texto,
      new_limit_or_cost: texto,
    }),
  ),
  edges: z.array(z.object({ id: texto, source: texto, target: texto, rationale: texto })),
  hyperedges: z.array(z.object({ id: texto, title: texto, theme: texto })),
  reading_tracks: z.array(z.object({ id: texto, title: texto, level: texto, description: texto })),
});

/** Identificador del elemento → campo original en inglés → texto. */
export type Textos = ReadonlyMap<string, ReadonlyMap<string, string>>;

/**
 * Arista cuyo `rationale` se escribió juntando textos de sus dos hitos (ver `componer`). Guarda
 * esos textos tal como están en el original.
 */
export interface AristaCompuesta {
  readonly id: string;
  readonly rationale: string;
  readonly origen: { readonly id: string; readonly arco: string; readonly limite: string };
  readonly destino: { readonly id: string; readonly mecanismo: string };
}

export interface GrafoLeido {
  readonly textos: Textos;
  readonly compuestas: readonly AristaCompuesta[];
}

/** Así se generaron 158 aristas del grafo: el arco y el límite del hito de origen, y el mecanismo del de destino. */
export function componer(arco: string, limite: string, mecanismo: string): string {
  return `[${arco}] ${limite} -> ${mecanismo}`;
}

export function leerGrafo(datos: unknown): GrafoLeido {
  const grafo = leerConEsquema(GrafoOriginal, datos, 'El grafo');
  const textos = new Map<string, ReadonlyMap<string, string>>();
  reunir(grafo.folders, CAMPOS_DE_TEXTO.folders, textos);
  reunir(grafo.milestones, CAMPOS_DE_TEXTO.milestones, textos);
  reunir(grafo.edges, CAMPOS_DE_TEXTO.edges, textos);
  reunir(grafo.hyperedges, CAMPOS_DE_TEXTO.hyperedges, textos);
  reunir(grafo.reading_tracks, CAMPOS_DE_TEXTO.reading_tracks, textos);

  const hitos = new Map(grafo.milestones.map((hito) => [hito.id, hito]));
  const compuestas = grafo.edges.flatMap((arista): AristaCompuesta[] => {
    const origen = hitos.get(arista.source);
    const destino = hitos.get(arista.target);
    if (origen === undefined || destino === undefined) return [];
    const compuesta = componer(
      origen.evolutionary_arc,
      origen.new_limit_or_cost,
      destino.mechanism_or_pattern,
    );
    if (arista.rationale !== compuesta) return [];
    return [
      {
        id: arista.id,
        rationale: arista.rationale,
        origen: { id: origen.id, arco: origen.evolutionary_arc, limite: origen.new_limit_or_cost },
        destino: { id: destino.id, mecanismo: destino.mechanism_or_pattern },
      },
    ];
  });
  return { textos, compuestas };
}

function reunir<C extends string>(
  elementos: readonly Readonly<Record<C | 'id', string>>[],
  campos: readonly C[],
  textos: Map<string, ReadonlyMap<string, string>>,
): void {
  for (const elemento of elementos) {
    if (textos.has(elemento.id)) {
      throw new Error(`El identificador «${elemento.id}» aparece dos veces en el grafo.`);
    }
    textos.set(elemento.id, new Map(campos.map((campo) => [campo, elemento[campo]])));
  }
}
