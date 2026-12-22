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

const DIRECCION_WEB = /^https?:\/\/([^/?#\s]+)([^?#\s]*)(\?[^#\s]*)?(?:#\S*)?$/iu;

/** Servidor, camino y consulta, escritos siempre igual: «docs.python.org/3/library». Nada, si no es una dirección web. */
function lugarDe(direccion: string): string | null {
  const [, servidor = '', camino = '', consulta = ''] = DIRECCION_WEB.exec(direccion) ?? [];
  if (servidor === '') return null;
  const limpio = servidor
    .toLowerCase()
    .replace(/^www\./u, '')
    .replace(/:(?:80|443)$/u, '');
  return `${limpio}${camino.replace(/\/$/u, '')}${consulta}`;
}

/** Dónde está una obra, se escriba como se escriba su dirección. De arXiv queda el número, sin formato ni versión. */
function sitioDe(direccion: string): string {
  const lugar = lugarDe(direccion) ?? direccion;
  const articulo = /^arxiv\.org\/(?:abs|pdf|html)\/(.+?)(?:v\d+)?(?:\.pdf)?$/u.exec(lugar)?.[1];
  return articulo === undefined ? lugar : `arxiv.org/${articulo}`;
}

/** Lugares cuyo contenido cambia sin que cambie la dirección, y cómo se fija cada uno. Vale el primero que toque. */
const CAMBIAN: readonly (readonly [lugar: RegExp, arreglo: string])[] = [
  [
    /^docs\.python\.org(?!\/release\/\d+\.\d+\.\d+(?:\/|$))/u,
    'lleva la versión entera, como «docs.python.org/release/3.15.3/»',
  ],
  [/^docs\.kernel\.org|^kernel\.org\/doc\/html(?!\/v\d)/u, 'está en «www.kernel.org/doc/html/v6.18/»'],
  [/^arxiv\.org\/(?:abs|pdf|html)\/(?!.*v\d+$)/u, 'acaba en la versión, como «1812.07527v3»'],
  [
    // Por el nombre, una rama («3.15», «v0.10») no se distingue de una etiqueta. Con «refs/tags/», sí.
    /^(?:github\.com\/[^/]+\/[^/]+\/(?:blob|tree|raw)|raw\.githubusercontent\.com\/[^/]+\/[^/]+)\/(?!(?:refs\/tags\/[^/]+|[0-9a-f]{40})(?:\/|$))/u,
    'lleva «refs/tags/» y la etiqueta, como «blob/refs/tags/v3.15.3/», o el commit entero',
  ],
  [
    /^github\.com\/[^/]+\/[^/]+(?:\/wiki(?:\/.*)?)?$/u,
    'es la de un archivo con su etiqueta, como «blob/refs/tags/v3.15.3/», o con el commit entero',
  ],
  [
    /^(?:[a-z.-]+\.)?(?:cppreference\.com|wikipedia\.org)\/(?!.*[?&]oldid=\d)/u,
    'es la de «Enlace permanente», con «oldid=»',
  ],
  [/^eel\.is(?:\/|$)/u, 'es la del borrador con su número, en open-std.org'],
  [
    // Dentro de una etiqueta o de un commit, «main» es una carpeta más: «src/main/java».
    /^(?!.*\/(?:refs\/tags\/[^/]+|[0-9a-f]{40})\/).*\/(?:latest|stable|current|nightly|main|master|trunk|HEAD)(?:\/|$)/u,
    'lleva el número de versión o la etiqueta en lugar de esa palabra',
  ],
];

/** `yaEstan` dice qué obra hay en cada sitio: las de la biblioteca y las añadidas que se han mirado antes. */
function defectosDe(anadida: ObraAnadida, yaEstan: ReadonlyMap<string, IdRecurso>): readonly string[] {
  const { id, canonical_url: direccion, year, first_year: primero, opened, chapters } = anadida;
  const repetida = yaEstan.get(sitioDe(direccion));
  const lugar = lugarDe(direccion);
  const cambia = CAMBIAN.find(([patron]) => patron.test(lugar ?? ''));
  return [
    ...(direccion.startsWith('https://') && lugar !== null
      ? []
      : ['su dirección tiene que ser una dirección web que empiece por «https://».']),
    ...(cambia === undefined
      ? []
      : [`su dirección cambia de contenido con el tiempo: la que no cambia ${cambia[1]}.`]),
    ...(repetida === undefined ? [] : [`ya está, como «${repetida}».`]),
    ...(primero <= year
      ? []
      : [`se publicó por primera vez en ${primero}, después de esta edición (${year}).`]),
    ...(year <= Number(opened.slice(0, 4)) ? [] : [`se abrió en ${opened}, antes de publicarse (${year}).`]),
    ...(chapters.length > 0 ? [] : ['falta decir qué capítulo la pide.']),
    ...(new Set(chapters).size === chapters.length ? [] : ['nombra dos veces el mismo capítulo.']),
    ...(anadida.related_ids.includes(id) ? ['dice que tiene relación consigo misma.'] : []),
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
  const yaEstan = new Map(biblioteca.map(({ id, canonical_url: direccion }) => [sitioDe(direccion), id]));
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
      ...defectosDe(anadida, yaEstan),
      ...anadida.related_ids
        .filter((otra) => !todas.has(otra))
        .map((otra) => `dice que tiene relación con «${otra}», que no existe.`),
    ];
    problemas.push(...suyos.map((defecto) => `La añadida «${id}»: ${defecto}`));
    yaEstan.set(sitioDe(anadida.canonical_url), id);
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
