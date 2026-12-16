/**
 * Integridad referencial del catálogo y el grafo, en todos los sentidos.
 *
 * Cada identificador nombrado existe; lo que se nombra en un sentido se nombra también en el otro (una
 * obra está en un hito si y solo si el hito la cita); y lo que el grafo calcula a partir de sus obras
 * (rutas de archivo, intervalos de años, cifras de cada carpeta) coincide con ellas. Si algo falla, el
 * libro enlazaría a una página que no existe o contaría algo que no es verdad.
 */
import type { ObraOriginal } from '../catalogo/original.ts';
import type { IdRecurso } from '../compartido/identificadores.ts';
import type { CarpetaOriginal, ClaseDeExtremo, DatosOriginales, IntervaloOriginal } from './original.ts';

interface ConId {
  readonly id: string;
}

function indice<T extends ConId>(elementos: readonly T[]): ReadonlyMap<string, T> {
  return new Map(elementos.map((elemento) => [elemento.id, elemento]));
}

function repetidos(elementos: readonly ConId[]): readonly string[] {
  const veces = new Map<string, number>();
  for (const { id } of elementos) veces.set(id, (veces.get(id) ?? 0) + 1);
  return [...veces].filter(([, n]) => n > 1).map(([id, n]) => `«${id}» aparece ${n} veces en el grafo.`);
}

const intervalo = ([desde, hasta]: IntervaloOriginal): string => `[${desde}, ${hasta}]`;

function anios(obras: readonly ObraOriginal[]): IntervaloOriginal | null {
  if (obras.length === 0) return null;
  const todos = obras.map((obra) => obra.year);
  return [Math.min(...todos), Math.max(...todos)];
}

const porCategoria = (cifras: Readonly<Record<string, number | undefined>>): string =>
  Object.entries(cifras)
    .flatMap(([categoria, n]) => (n === undefined ? [] : [`${categoria} ${n}`]))
    .sort()
    .join(', ');

/** Cada cifra de la carpeta: lo que dice el grafo y lo que dan sus obras. */
function cifras(
  carpeta: CarpetaOriginal,
  obras: readonly ObraOriginal[],
): readonly (readonly [string, string, string])[] {
  const { stats } = carpeta;
  const suma = (valor: (obra: ObraOriginal) => number | null): number =>
    obras.reduce((total, obra) => total + (valor(obra) ?? 0), 0);
  const cuantas = (condicion: (obra: ObraOriginal) => boolean): number => obras.filter(condicion).length;
  const categorias: Record<string, number> = {};
  for (const obra of obras) categorias[obra.category] = (categorias[obra.category] ?? 0) + 1;
  const sueltas = suma((obra) => obra.pdf_pages);
  const comprimidas = suma((obra) => obra.embedded_zip_pdf_pages);
  const span = anios(obras);
  return [
    ['total_entries', `${stats.total_entries}`, `${obras.length}`],
    ['downloaded_files', `${stats.downloaded_files}`, `${cuantas((obra) => obra.local_path !== null)}`],
    [
      'commercial_references',
      `${stats.commercial_references}`,
      `${cuantas((obra) => obra.access_group === 'commercial_reference')}`,
    ],
    ['size_bytes', `${stats.size_bytes}`, `${suma((obra) => obra.size_bytes)}`],
    [
      'standalone_pdf_count',
      `${stats.standalone_pdf_count}`,
      `${cuantas((obra) => obra.pdf_pages !== null)}`,
    ],
    ['standalone_pdf_pages', `${stats.standalone_pdf_pages}`, `${sueltas}`],
    ['embedded_zip_pdf_pages', `${stats.embedded_zip_pdf_pages}`, `${comprimidas}`],
    ['total_verified_pdf_pages', `${stats.total_verified_pdf_pages}`, `${sueltas + comprimidas}`],
    ['year_span', intervalo(stats.year_span), span === null ? 'ninguno' : intervalo(span)],
    ['by_category', porCategoria(stats.by_category), porCategoria(categorias)],
  ];
}

export function defectosDeIntegridad(datos: DatosOriginales): readonly string[] {
  const obras = indice(datos.obras);
  const hitos = indice(datos.hitos);
  const hiperaristas = indice(datos.hiperaristas);
  const rutas = indice(datos.rutas);
  const carpetas = indice(datos.carpetas);
  const defectos: string[] = [
    ...repetidos(datos.hitos),
    ...repetidos(datos.aristas),
    ...repetidos(datos.hiperaristas),
    ...repetidos(datos.rutas),
    ...repetidos(datos.carpetas),
  ];

  function colgantes(
    origen: string,
    campo: string,
    ids: readonly string[],
    destinos: ReadonlyMap<string, unknown>,
  ): void {
    for (const id of ids) {
      if (!destinos.has(id)) defectos.push(`«${origen}»: ${campo} nombra «${id}», que no existe.`);
    }
  }

  function reciprocos<T>(
    origen: string,
    campo: string,
    ids: readonly string[],
    destinos: ReadonlyMap<string, T>,
    campoInverso: string,
    inversos: (destino: T) => readonly string[],
  ): void {
    for (const id of ids) {
      const destino = destinos.get(id);
      if (destino !== undefined && !inversos(destino).includes(origen)) {
        defectos.push(
          `«${origen}» nombra a «${id}» en ${campo}, pero «${id}» no nombra a «${origen}» en ${campoInverso}.`,
        );
      }
    }
  }

  const existentes = (ids: readonly IdRecurso[]): readonly ObraOriginal[] =>
    ids.flatMap((id) => obras.get(id) ?? []);

  /** Rutas e intervalo de años que el grafo repite a partir de sus obras. */
  function calculados(
    origen: string,
    ids: readonly IdRecurso[],
    archivos: { readonly campo: string; readonly valor: readonly string[] },
    span: IntervaloOriginal | null,
  ): void {
    const suyas = existentes(ids);
    if (ids.length === 0) {
      defectos.push(`«${origen}»: no nombra ninguna obra.`);
      return;
    }
    const esperadas = suyas.flatMap((obra) => (obra.local_path === null ? [] : [obra.local_path]));
    if (esperadas.join('\n') !== archivos.valor.join('\n')) {
      defectos.push(`«${origen}»: ${archivos.campo} no coincide con las rutas de sus obras.`);
    }
    const debe = anios(suyas);
    if (span !== null && debe !== null && intervalo(span) !== intervalo(debe)) {
      defectos.push(`«${origen}»: year_span debería ser ${intervalo(debe)}, los años de sus obras.`);
    }
  }

  function cuenta(origen: string, campo: string, dice: number, lista: string, tiene: number): void {
    if (dice !== tiene) defectos.push(`«${origen}»: ${campo} dice ${dice} y ${lista} tiene ${tiene}.`);
  }

  for (const obra of datos.obras) {
    colgantes(obra.id, 'related_ids', obra.related_ids, obras);
    colgantes(obra.id, 'shared_sha256_ids', obra.shared_sha256_ids, obras);
    colgantes(obra.id, 'milestone_ids', obra.milestone_ids, hitos);
    colgantes(obra.id, 'hyperedge_ids', obra.hyperedge_ids, hiperaristas);
    colgantes(obra.id, 'reading_tracks', obra.reading_tracks, rutas);
    colgantes(obra.id, 'topic_folder', [obra.topic_folder], carpetas);
    colgantes(obra.id, 'related_folders', obra.related_folders, carpetas);
    reciprocos(obra.id, 'milestone_ids', obra.milestone_ids, hitos, 'resource_ids', (h) => h.resource_ids);
    reciprocos(
      obra.id,
      'hyperedge_ids',
      obra.hyperedge_ids,
      hiperaristas,
      'landmark_resource_ids',
      (h) => h.landmark_resource_ids,
    );
    reciprocos(obra.id, 'reading_tracks', obra.reading_tracks, rutas, 'resource_ids', (r) => r.resource_ids);
  }

  for (const hito of datos.hitos) {
    colgantes(hito.id, 'resource_ids', hito.resource_ids, obras);
    colgantes(hito.id, 'domain_folders', hito.domain_folders, carpetas);
    reciprocos(hito.id, 'resource_ids', hito.resource_ids, obras, 'milestone_ids', (o) => o.milestone_ids);
    calculados(hito.id, hito.resource_ids, { campo: 'local_paths', valor: hito.local_paths }, hito.year_span);
  }

  const extremos: Readonly<
    Record<ClaseDeExtremo, { readonly nombre: string; readonly ids: ReadonlyMap<string, unknown> }>
  > = {
    folder: { nombre: 'la carpeta', ids: carpetas },
    milestone: { nombre: 'el hito', ids: hitos },
  };
  const vistas = new Map<string, string>();
  for (const arista of datos.aristas) {
    for (const [campo, id, clase] of [
      ['source', arista.source, arista.source_type],
      ['target', arista.target, arista.target_type],
    ] as const) {
      const { nombre, ids } = extremos[clase];
      if (!ids.has(id)) defectos.push(`«${arista.id}»: ${campo} nombra ${nombre} «${id}», que no existe.`);
    }
    if (arista.source === arista.target && arista.source_type === arista.target_type) {
      defectos.push(`«${arista.id}» une «${arista.source}» consigo mismo.`);
    }
    const clave = `${arista.source}\n${arista.target}\n${arista.type}`;
    const anterior = vistas.get(clave);
    if (anterior === undefined) vistas.set(clave, arista.id);
    else defectos.push(`«${arista.id}» repite la arista «${anterior}».`);
  }

  for (const he of datos.hiperaristas) {
    colgantes(he.id, 'folders', he.folders, carpetas);
    colgantes(he.id, 'landmark_resource_ids', he.landmark_resource_ids, obras);
    colgantes(he.id, 'milestone_ids', he.milestone_ids, hitos);
    reciprocos(
      he.id,
      'landmark_resource_ids',
      he.landmark_resource_ids,
      obras,
      'hyperedge_ids',
      (o) => o.hyperedge_ids,
    );
    reciprocos(he.id, 'folders', he.folders, carpetas, 'hyperedge_ids', (c) => c.hyperedge_ids);
    cuenta(he.id, 'folder_count', he.folder_count, 'folders', he.folders.length);
    cuenta(
      he.id,
      'landmark_count',
      he.landmark_count,
      'landmark_resource_ids',
      he.landmark_resource_ids.length,
    );
    calculados(
      he.id,
      he.landmark_resource_ids,
      { campo: 'landmark_local_paths', valor: he.landmark_local_paths },
      he.year_span,
    );
  }

  for (const ruta of datos.rutas) {
    colgantes(ruta.id, 'folders', ruta.folders, carpetas);
    colgantes(ruta.id, 'resource_ids', ruta.resource_ids, obras);
    reciprocos(ruta.id, 'resource_ids', ruta.resource_ids, obras, 'reading_tracks', (o) => o.reading_tracks);
    cuenta(ruta.id, 'resource_count', ruta.resource_count, 'resource_ids', ruta.resource_ids.length);
    calculados(ruta.id, ruta.resource_ids, { campo: 'local_paths', valor: ruta.local_paths }, null);
  }

  const obrasPorCarpeta = new Map<string, ObraOriginal[]>();
  for (const obra of obras.values()) {
    obrasPorCarpeta.set(obra.topic_folder, [...(obrasPorCarpeta.get(obra.topic_folder) ?? []), obra]);
  }
  for (const carpeta of datos.carpetas) {
    colgantes(carpeta.id, 'prerequisites', carpeta.prerequisites, carpetas);
    colgantes(carpeta.id, 'downstream_folders', carpeta.downstream_folders, carpetas);
    colgantes(carpeta.id, 'entry_point_ids', carpeta.entry_point_ids, obras);
    colgantes(carpeta.id, 'hyperedge_ids', carpeta.hyperedge_ids, hiperaristas);
    reciprocos(carpeta.id, 'hyperedge_ids', carpeta.hyperedge_ids, hiperaristas, 'folders', (h) => h.folders);
    reciprocos(
      carpeta.id,
      'prerequisites',
      carpeta.prerequisites,
      carpetas,
      'downstream_folders',
      (c) => c.downstream_folders,
    );
    for (const entrada of existentes(carpeta.entry_point_ids)) {
      if (entrada.topic_folder !== carpeta.id) {
        defectos.push(
          `«${carpeta.id}»: entry_point_ids nombra «${entrada.id}», que es de la carpeta «${entrada.topic_folder}».`,
        );
      }
    }
    for (const [campo, dice, dan] of cifras(carpeta, obrasPorCarpeta.get(carpeta.id) ?? [])) {
      if (dan !== dice) defectos.push(`«${carpeta.id}»: stats.${campo} dice ${dice} y sus obras dan ${dan}.`);
    }
  }
  return defectos;
}
