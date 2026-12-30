/**
 * Con qué otros hitos está unido cada uno, y qué quiere decir cada unión para quien lo lee.
 *
 * El grafo guarda un tipo por vínculo. Aquí se mira desde uno de sus dos hitos: el mismo vínculo que en la página
 * de C++ dice «resolvió lo que C había dejado pendiente», en la de C dice «lo resolvió C++».
 */
import type { IdArista } from '#dominio/compartido/identificadores.ts';
import type { HistoriaIndexada, Vinculo } from '#dominio/hipergrafo/consultas.ts';
import type { Arista, Hito, TipoDeArista } from '#dominio/hipergrafo/hipergrafo.ts';
import { vecinos } from '#dominio/hipergrafo/textos.ts';

/** De lo que vino antes a lo que vino después, y al final lo que solo se parece. */
export const CLASES_DE_UNION = [
  'resuelve',
  'parte-de',
  'lo-resuelve',
  'influye-en',
  'comparar',
  'memoria-y-maquina',
  'mismo-asunto',
] as const;
export type ClaseDeUnion = (typeof CLASES_DE_UNION)[number];

export interface Union {
  readonly arista: IdArista;
  readonly hito: Hito;
  readonly porQue: string;
}

export interface GrupoDeUniones {
  readonly clase: ClaseDeUnion;
  readonly uniones: readonly Union[];
}

/** Los que solo van seguidos en la lista de su asunto están en `vecinosDeAsunto`: no dicen nada más. */
const diceAlgo = ({ arista, desde }: Vinculo): boolean => arista.porQue !== vecinos(desde.arco);

/** Lo que dice un vínculo en la página del hito al que llega y en la del hito del que sale. */
const DESDE_CADA_LADO: Readonly<Record<TipoDeArista, readonly [llega: ClaseDeUnion, sale: ClaseDeUnion]>> = {
  problem_to_solution: ['resuelve', 'lo-resuelve'],
  historical_influence: ['parte-de', 'influye-en'],
  prerequisite: ['parte-de', 'influye-en'],
  cross_language_contrast: ['comparar', 'comparar'],
  memory_hardware_link: ['memoria-y-maquina', 'memoria-y-maquina'],
  bottom_up_abstraction: ['memoria-y-maquina', 'memoria-y-maquina'],
  top_down_lowering: ['memoria-y-maquina', 'memoria-y-maquina'],
  related_topic: ['mismo-asunto', 'mismo-asunto'],
};

/** ¿Uno llevó al otro? Los demás vínculos dicen que se parecen en algo. */
export const esCausa = ({ tipo }: Pick<Arista, 'tipo'>): boolean =>
  tipo === 'problem_to_solution' || tipo === 'historical_influence';

/** Los vínculos que tienen algo que contar, en el orden de la historia. */
export const vinculosContados = ({ vinculos }: HistoriaIndexada): readonly Vinculo[] =>
  vinculos.filter(diceAlgo);

export function unionesDe(historia: HistoriaIndexada, id: string): readonly GrupoDeUniones[] {
  const todas = [
    ...historia
      .llegan(id)
      .filter(diceAlgo)
      .map(({ arista, desde }) => ({ arista, hito: desde, clase: DESDE_CADA_LADO[arista.tipo][0] })),
    ...historia
      .salen(id)
      .filter(diceAlgo)
      .map(({ arista, hacia }) => ({ arista, hito: hacia, clase: DESDE_CADA_LADO[arista.tipo][1] })),
  ].sort((a, b) => historia.posicion(a.hito.id) - historia.posicion(b.hito.id));
  return CLASES_DE_UNION.flatMap((clase) => {
    const uniones = todas
      .filter((una) => una.clase === clase)
      .map(({ arista, hito }) => ({ arista: arista.id, hito, porQue: arista.porQue }));
    return uniones.length === 0 ? [] : [{ clase, uniones }];
  });
}

export interface VecinosDeAsunto {
  readonly antes: Hito | null;
  readonly despues: Hito | null;
}

/** El anterior y el siguiente del mismo asunto, por años. Ir detrás no es responder. */
export function vecinosDeAsunto({ hitos }: HistoriaIndexada, hito: Hito): VecinosDeAsunto {
  const lista = hitos.filter(({ arco }) => arco === hito.arco);
  const lugar = lista.findIndex(({ id }) => id === hito.id);
  return { antes: lista[lugar - 1] ?? null, despues: lista[lugar + 1] ?? null };
}
