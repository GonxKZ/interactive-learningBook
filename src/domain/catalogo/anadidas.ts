/**
 * Las obras que el libro cita y la biblioteca descargada no tiene. Se escriben a mano en `datos/anadidas/`, una por
 * archivo, con los campos del catálogo que tienen sentido sin documento y tres más: qué edición es, qué día se abrió
 * y qué capítulos la piden.
 *
 * Pasan por la misma traducción que las demás. Llevan `anadida`, y con eso quien cuenta la biblioteca las deja fuera.
 */
import type { IdCapitulo, IdRecurso } from '../compartido/identificadores.ts';
import { analizarMarcado } from '../texto/marcado.ts';
import type { ObraOriginal } from './original.ts';
import type { Recurso } from './recurso.ts';

type CampoDelCatalogo =
  | 'id'
  | 'title'
  | 'authors'
  | 'year'
  | 'first_year'
  | 'category'
  | 'topic_folder'
  | 'subtopics'
  | 'level'
  | 'language'
  | 'canonical_url'
  | 'access_group'
  | 'access_type'
  | 'license'
  | 'license_family'
  | 'related_ids'
  | 'why_essential'
  | 'web_ready_summary';

export interface ObraAnadida extends Pick<ObraOriginal, CampoDelCatalogo> {
  /** La versión, la etiqueta o la fecha que fija su texto: «Python 3.15.3». */
  readonly edition: string;
  /** El día en que se abrió y se copiaron sus datos: «2026-12-22». */
  readonly opened: string;
  /** Los capítulos que la piden. Cuando están escritos, alguien tiene que citarla. */
  readonly chapters: readonly IdCapitulo[];
}

/** Direcciones cuyo contenido cambia sin que cambie la dirección, y cómo se fija cada una. */
const CAMBIAN: readonly (readonly [direccion: RegExp, arreglo: string])[] = [
  [/^https:\/\/docs\.python\.org\/(?!\d+\.\d+\/)/u, 'lleva la versión, como «docs.python.org/3.15/»'],
  [
    /^https:\/\/docs\.kernel\.org\/|^https:\/\/www\.kernel\.org\/doc\/html\/(?!v\d)/u,
    'está en «www.kernel.org/doc/html/v6.18/»',
  ],
  [/^https:\/\/arxiv\.org\/(?:abs|pdf)\/(?!.*v\d+$)/u, 'acaba en la versión, como «1812.07527v3»'],
  [
    /\/(?:latest|stable|current|nightly|main|master|trunk|HEAD|refs\/heads)(?:\/|$)/u,
    'lleva el número de versión o la etiqueta en lugar de esa palabra',
  ],
];

function defectosDe(anadida: ObraAnadida, enLaBiblioteca: ReadonlyMap<string, IdRecurso>): readonly string[] {
  const { canonical_url: direccion, year, first_year: primero, opened, chapters } = anadida;
  const repetida = enLaBiblioteca.get(direccion);
  return [
    ...(direccion.startsWith('https://') ? [] : [`su dirección tiene que empezar por «https://».`]),
    ...CAMBIAN.filter(([cambia]) => cambia.test(direccion)).map(
      ([, arreglo]) => `su dirección cambia de contenido con el tiempo: la que no cambia ${arreglo}.`,
    ),
    ...(repetida === undefined ? [] : [`ya está en la biblioteca, como «${repetida}».`]),
    ...(primero <= year
      ? []
      : [`se publicó por primera vez en ${primero}, después de esta edición (${year}).`]),
    ...(year <= Number(opened.slice(0, 4)) ? [] : [`se abrió en ${opened}, antes de publicarse (${year}).`]),
    ...(chapters.length > 0 ? [] : ['falta decir qué capítulo la pide.']),
    ...(anadida.access_group === 'user_original_source' ? ['un documento de origen no se puede citar.'] : []),
    ...[anadida.why_essential, anadida.web_ready_summary].flatMap((texto) => analizarMarcado(texto).errores),
  ];
}

const comoObra = ({ edition: _, opened: __, chapters: ___, ...obra }: ObraAnadida): ObraOriginal => ({
  ...obra,
  source_id: obra.id,
  decade: `${Math.floor(obra.year / 10)}0s`,
  reading_order: 1,
  prerequisites: [],
  local_path: null,
  sha256: null,
  size_bytes: null,
  format: 'external',
  pdf_pages: null,
  embedded_zip_pdf_pages: null,
  verified: false,
  is_canonical_sha_copy: true,
  shared_sha256_ids: [],
  shared_in_folders: [obra.topic_folder],
  related_folders: [],
  hyperedge_ids: [],
  milestone_ids: [],
  reading_tracks: [],
});

export interface AnadidasComprobadas {
  /** Las que se pueden traducir, con todos los campos del catálogo. */
  readonly obras: readonly ObraOriginal[];
  readonly problemas: readonly string[];
}

/** Comprueba las añadidas contra la biblioteca. Una repetida no sigue: taparía a la que ya estaba. */
export function comprobarAnadidas(
  anadidas: readonly ObraAnadida[],
  biblioteca: readonly ObraOriginal[],
): AnadidasComprobadas {
  const propias = new Set(biblioteca.map(({ id }) => id));
  const direcciones = new Map(biblioteca.map(({ id, canonical_url: direccion }) => [direccion, id]));
  const todas = new Set([...propias, ...anadidas.map(({ id }) => id)]);
  const obras: ObraOriginal[] = [];
  const problemas: string[] = [];
  for (const anadida of anadidas) {
    const { id } = anadida;
    if (propias.has(id)) {
      problemas.push(`La añadida «${id}» se llama como una obra de la biblioteca.`);
      continue;
    }
    const suyos = [
      ...defectosDe(anadida, direcciones),
      ...anadida.related_ids
        .filter((otra) => !todas.has(otra))
        .map((otra) => `dice que tiene relación con «${otra}», que no existe.`),
    ];
    problemas.push(...suyos.map((defecto) => `La añadida «${id}»: ${defecto}`));
    obras.push(comoObra(anadida));
  }
  return { obras, problemas };
}

/** Pone a cada añadida, ya traducida, lo que la distingue de una obra de la biblioteca. */
export function marcarAnadidas(
  recursos: ReadonlyMap<IdRecurso, Recurso>,
  anadidas: readonly ObraAnadida[],
): ReadonlyMap<IdRecurso, Recurso> {
  const marcados = new Map(recursos);
  for (const { id, edition: edicion, opened: abierta, chapters: capitulos } of anadidas) {
    const recurso = recursos.get(id);
    if (recurso !== undefined) marcados.set(id, { ...recurso, anadida: { edicion, abierta, capitulos } });
  }
  return marcados;
}
