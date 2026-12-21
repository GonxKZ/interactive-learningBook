/**
 * Que cada obra del catálogo diga una sola cosa de sí misma. Una referencia comercial con archivo, un PDF
 * sin páginas o dos fichas del mismo archivo que no se conocen son errores del catálogo, y el libro no se
 * construye sobre ellos: la construcción se detiene y dice cuál.
 *
 * Que los identificadores a los que apunta cada obra existan se comprueba en `hipergrafo/integridad.ts`.
 */
import type { IdRecurso } from '../compartido/identificadores.ts';
import { FORMATOS_SIN_ARCHIVO } from './original.ts';
import type { ObraOriginal } from './original.ts';

const CARPETA_DE_ORIGEN = '00_fuentes_origen';
const DIRECCION_WEB = /^https?:\/\/\S+$/u;
const CARACTER_PROHIBIDO_EN_RUTA = /[\\%:\p{Cc}]/u;
const SIN_ARCHIVO: ReadonlySet<string> = new Set(FORMATOS_SIN_ARCHIVO);

/**
 * Una ruta relativa que no puede salir de la carpeta en la que se resuelve: sin tramos vacíos, «.» ni
 * «..», sin barra inicial ni invertida, sin «%» (nada que decodificar dos veces), sin «:» y sin
 * caracteres de control.
 */
export function esRutaSegura(ruta: string): boolean {
  if (ruta === '' || CARACTER_PROHIBIDO_EN_RUTA.test(ruta)) return false;
  return ruta.split('/').every((tramo) => tramo !== '' && tramo !== '.' && tramo !== '..');
}

function repetidos(valores: readonly string[]): readonly string[] {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const valor of valores) {
    if (vistos.has(valor)) repetidos.add(valor);
    vistos.add(valor);
  }
  return [...repetidos];
}

const LISTAS = [
  'authors',
  'subtopics',
  'prerequisites',
  'related_ids',
  'related_folders',
  'hyperedge_ids',
  'milestone_ids',
  'reading_tracks',
  'shared_sha256_ids',
] as const;

const tieneArchivo = (obra: ObraOriginal): boolean =>
  obra.local_path !== null ||
  obra.sha256 !== null ||
  obra.size_bytes !== null ||
  obra.pdf_pages !== null ||
  obra.shared_in_folders.length > 0 ||
  obra.shared_sha256_ids.length > 0 ||
  !obra.is_canonical_sha_copy;

function defectosDeUnaObra(
  obra: ObraOriginal,
  porId: ReadonlyMap<IdRecurso, ObraOriginal>,
): readonly string[] {
  const defectos: string[] = [];
  const di = (texto: string): void => {
    defectos.push(`«${obra.id}»: ${texto}`);
  };

  const comercial = obra.access_group === 'commercial_reference';
  if (
    comercial !== (obra.category === 'referencia_comercial') ||
    comercial !== SIN_ARCHIVO.has(obra.format)
  ) {
    di(
      `el catálogo no aclara si está a la venta (access_group «${obra.access_group}», category «${obra.category}», format «${obra.format}»).`,
    );
  }
  if (comercial && tieneArchivo(obra)) di('es una referencia comercial y tiene archivo.');
  if (!comercial && (obra.local_path === null || obra.sha256 === null || obra.size_bytes === null)) {
    di('no está a la venta y le falta el archivo (local_path, sha256 o size_bytes).');
  }
  if (!comercial && obra.pdf_pages !== null && obra.format !== 'pdf') {
    di(`dice que tiene ${obra.pdf_pages} páginas de PDF y su formato es «${obra.format}».`);
  }
  if (obra.format === 'pdf' && obra.pdf_pages === null) di('es un PDF y no dice cuántas páginas tiene.');

  const origen = obra.access_group === 'user_original_source';
  if (origen && obra.topic_folder !== CARPETA_DE_ORIGEN) {
    di('es un documento de origen y está fuera de 00_fuentes_origen.');
  }
  if (!origen && obra.topic_folder === CARPETA_DE_ORIGEN) {
    di('está en 00_fuentes_origen y no es un documento de origen.');
  }
  if (origen && (obra.authors.length > 0 || obra.canonical_url !== '')) {
    di('un documento de origen se publica sin autores ni dirección.');
  }
  if (!origen && !DIRECCION_WEB.test(obra.canonical_url))
    di(`«${obra.canonical_url}» no es una dirección web.`);
  if (!obra.verified) di('el catálogo no la da por verificada.');

  const decada = `${Math.floor(obra.year / 10) * 10}s`;
  if (obra.decade !== decada) di(`«${obra.decade}» no es la década de ${obra.year}.`);
  if (obra.first_year > obra.year) {
    di(
      `dice que se publicó por primera vez en ${obra.first_year}, después que esta edición, de ${obra.year}.`,
    );
  }

  if (obra.local_path !== null) {
    if (!esRutaSegura(obra.local_path)) di(`la ruta «${obra.local_path}» no es segura.`);
    else if (
      !obra.local_path.startsWith(`${obra.topic_folder}/`) ||
      !obra.local_path.endsWith(`.${obra.format}`)
    ) {
      di(`la ruta «${obra.local_path}» no está en su carpeta o no acaba en «.${obra.format}».`);
    }
  }

  for (const campo of ['related_ids', 'prerequisites', 'shared_sha256_ids'] as const) {
    if (obra[campo].includes(obra.id)) di(`se nombra a sí misma en ${campo}.`);
  }
  if (obra.related_folders.includes(obra.topic_folder)) di('related_folders repite su propia carpeta.');
  for (const campo of LISTAS) {
    for (const valor of repetidos(obra[campo])) di(`${campo} repite «${valor}».`);
  }

  if (!comercial) {
    const companeras = obra.shared_sha256_ids.flatMap((id) => {
      const otra = porId.get(id);
      return otra === undefined ? [] : [otra];
    });
    const carpetas = [...new Set([obra, ...companeras].map((una) => una.topic_folder))].sort();
    if (carpetas.join() !== obra.shared_in_folders.join()) {
      di(`shared_in_folders debería ser ${carpetas.join(', ')}.`);
    }
  }
  for (const otra of obra.shared_sha256_ids.flatMap((id) => porId.get(id) ?? [])) {
    if (!otra.shared_sha256_ids.includes(obra.id)) {
      defectos.push(
        `«${obra.id}» nombra a «${otra.id}» en shared_sha256_ids y «${otra.id}» no la nombra a ella.`,
      );
    }
    if (obra.id < otra.id && (obra.sha256 !== otra.sha256 || obra.size_bytes !== otra.size_bytes)) {
      defectos.push(
        `«${obra.id}» y «${otra.id}» dicen compartir archivo y no tienen el mismo SHA-256 y tamaño.`,
      );
    }
  }
  return defectos;
}

function defectosDeUnArchivo(sha256: string, fichas: readonly ObraOriginal[]): readonly string[] {
  const defectos: string[] = [];
  const archivo = `El archivo ${sha256.slice(0, 12)}…`;
  const ids = fichas.map((ficha) => ficha.id);
  const seNombran = fichas.every(
    (ficha) =>
      [...new Set(ficha.shared_sha256_ids)].sort().join() ===
      ids
        .filter((id) => id !== ficha.id)
        .sort()
        .join(),
  );
  if (!seNombran) {
    defectos.push(
      `${archivo} lo tienen ${ids.map((id) => `«${id}»`).join(' y ')}, y no todas se nombran entre sí.`,
    );
  }
  const originales = fichas.filter((ficha) => ficha.is_canonical_sha_copy).map((ficha) => `«${ficha.id}»`);
  if (originales.length !== 1) {
    defectos.push(
      `${archivo} tiene ${originales.length} fichas originales y debe tener una: ${originales.join(', ') || 'ninguna'}.`,
    );
  }
  return defectos;
}

export function defectosDeLasObras(obras: readonly ObraOriginal[]): readonly string[] {
  const defectos: string[] = [];
  const porId = new Map<IdRecurso, ObraOriginal>();
  const apariciones = new Map<IdRecurso, number>();
  for (const obra of obras) {
    porId.set(obra.id, obra);
    apariciones.set(obra.id, (apariciones.get(obra.id) ?? 0) + 1);
  }
  for (const [id, veces] of apariciones) {
    if (veces > 1) defectos.push(`«${id}» aparece ${veces} veces en el catálogo.`);
  }
  for (const obra of porId.values()) defectos.push(...defectosDeUnaObra(obra, porId));

  const porArchivo = new Map<string, ObraOriginal[]>();
  for (const obra of porId.values()) {
    if (obra.sha256 !== null) porArchivo.set(obra.sha256, [...(porArchivo.get(obra.sha256) ?? []), obra]);
  }
  for (const [sha256, fichas] of porArchivo) defectos.push(...defectosDeUnArchivo(sha256, fichas));
  return defectos;
}
