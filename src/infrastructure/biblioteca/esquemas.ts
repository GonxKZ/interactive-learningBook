/**
 * Esquemas estrictos de todo lo que la biblioteca lee: los dos maestros tal como son, la instantánea, su
 * sello y las tablas escritas a mano. Un campo de más, de menos o con otro tipo es un error que dice en
 * qué dato está (`problemas.ts`).
 *
 * Las claves van en el orden de los maestros: Zod construye cada objeto en el orden de su esquema, y así
 * la instantánea se lee junto al original sin saltos.
 */
import { z } from 'zod';
import type { ObraAnadida } from '#dominio/catalogo/anadidas.ts';
import { ACCESOS } from '#dominio/catalogo/recurso.ts';
import type { Prerrequisito } from '#dominio/catalogo/recurso.ts';
import type { CorreccionDeObra } from '#dominio/catalogo/correcciones.ts';
import {
  CATEGORIAS,
  FAMILIAS_ANADIDAS,
  FAMILIAS_DE_LICENCIA,
  GRUPOS_DE_ACCESO,
  IDIOMAS,
  NIVELES_DEL_CATALOGO,
} from '#dominio/catalogo/original.ts';
import type { ObraOriginal } from '#dominio/catalogo/original.ts';
import { BLOQUES, CARPETAS } from '#dominio/compartido/identificadores.ts';
import { TIPOS_DEL_ORIGINAL } from '#dominio/hipergrafo/hipergrafo.ts';
import { CLASES_DE_EXTREMO, DIRECCIONES_DEL_GRAFO, NIVELES_DE_RUTA } from '#dominio/hipergrafo/original.ts';
import type {
  AristaOriginal,
  CarpetaOriginal,
  HiperaristaOriginal,
  HitoOriginal,
  RutaOriginal,
} from '#dominio/hipergrafo/original.ts';
import type { CorreccionDeContenido } from '#dominio/hipergrafo/textos.ts';

const texto = z.string().min(1);
const entero = z.int().nonnegative();
const positivo = z.int().positive();
const anio = z.int();
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);
const sha256 = z.string().regex(/^[0-9a-f]{64}$/u);
const intervalo = z.tuple([anio, anio]);
const PATRON_DE_ID = /^[a-z0-9][a-z0-9._-]*$/u;
const conPrefijo = <P extends string>(prefijo: P) =>
  z.templateLiteral([prefijo, z.string().regex(PATRON_DE_ID)]);

export const idObra = z.string().regex(PATRON_DE_ID);
export const idHito = conPrefijo('ms-');
export const idArista = conPrefijo('e-');
export const idHiperarista = conPrefijo('he-');
export const idRuta = conPrefijo('track-');
export const idCarpeta = z.enum(CARPETAS);
const categoria = z.enum(CATEGORIAS);

export const esquemaDeObra = z.strictObject({
  id: idObra,
  source_id: texto,
  year: anio,
  first_year: anio,
  decade: z.string().regex(/^\d{3}0s$/u),
  title: texto,
  authors: z.array(texto),
  category: categoria,
  topic_folder: idCarpeta,
  subtopics: z.array(texto),
  reading_order: positivo,
  level: z.enum(NIVELES_DEL_CATALOGO),
  prerequisites: z.array(texto),
  canonical_url: z.string(),
  local_path: texto.nullable(),
  sha256: sha256.nullable(),
  size_bytes: positivo.nullable(),
  format: texto,
  pdf_pages: positivo.nullable(),
  embedded_zip_pdf_pages: positivo.nullable(),
  access_type: texto,
  access_group: z.enum(GRUPOS_DE_ACCESO),
  license: texto,
  license_family: z.enum(FAMILIAS_DE_LICENCIA),
  language: z.enum(IDIOMAS),
  why_essential: texto,
  web_ready_summary: texto,
  verified: z.boolean(),
  is_canonical_sha_copy: z.boolean(),
  shared_sha256_ids: z.array(idObra),
  shared_in_folders: z.array(idCarpeta),
  related_ids: z.array(idObra),
  related_folders: z.array(idCarpeta),
  hyperedge_ids: z.array(idHiperarista),
  milestone_ids: z.array(idHito),
  reading_tracks: z.array(idRuta),
}) satisfies z.ZodType<ObraOriginal>;

export const esquemaDeHito = z.strictObject({
  id: idHito,
  year: anio,
  era: texto,
  evolutionary_arc: texto,
  title: texto,
  domain_folders: z.array(idCarpeta),
  resource_ids: z.array(idObra),
  category: categoria,
  previous_problem: texto,
  mechanism_or_pattern: texto,
  what_it_solved: texto,
  new_limit_or_cost: texto,
  local_paths: z.array(texto),
  year_span: intervalo,
}) satisfies z.ZodType<HitoOriginal>;

const extremo = z.union([idCarpeta, idHito]);

export const esquemaDeArista = z.strictObject({
  id: idArista,
  source: extremo,
  source_type: z.enum(CLASES_DE_EXTREMO),
  target: extremo,
  target_type: z.enum(CLASES_DE_EXTREMO),
  type: z.enum(TIPOS_DEL_ORIGINAL),
  rationale: texto,
}) satisfies z.ZodType<AristaOriginal>;

export const esquemaDeHiperarista = z.strictObject({
  id: idHiperarista,
  title: texto,
  theme: texto,
  folders: z.array(idCarpeta),
  landmark_resource_ids: z.array(idObra),
  landmark_local_paths: z.array(texto),
  year_span: intervalo,
  folder_count: entero,
  landmark_count: entero,
  milestone_ids: z.array(idHito),
}) satisfies z.ZodType<HiperaristaOriginal>;

export const esquemaDeRuta = z.strictObject({
  id: idRuta,
  title: texto,
  direction: z.enum(DIRECCIONES_DEL_GRAFO),
  level: z.enum(NIVELES_DE_RUTA),
  description: texto,
  folders: z.array(idCarpeta),
  resource_ids: z.array(idObra),
  local_paths: z.array(texto),
  resource_count: entero,
}) satisfies z.ZodType<RutaOriginal>;

const cifrasDeCarpeta = z.strictObject({
  total_entries: entero,
  downloaded_files: entero,
  commercial_references: entero,
  size_bytes: entero,
  standalone_pdf_count: entero,
  standalone_pdf_pages: entero,
  embedded_zip_pdf_pages: entero,
  total_verified_pdf_pages: entero,
  year_span: intervalo,
  by_category: z.partialRecord(categoria, positivo),
});

export const esquemaDeCarpeta = z.strictObject({
  id: idCarpeta,
  title: texto,
  pillar: texto,
  prompt_blocks: z.array(z.union([z.enum(BLOQUES), z.literal('Transversal A-T')])).min(1),
  description: texto,
  prerequisites: z.array(idCarpeta),
  downstream_folders: z.array(idCarpeta),
  stats: cifrasDeCarpeta,
  entry_point_ids: z.array(idObra),
  hyperedge_ids: z.array(idHiperarista),
}) satisfies z.ZodType<CarpetaOriginal>;

const recuento = z.record(z.string(), entero);

/** `CATALOGO_MAESTRO.json` entero. `root_directory` es una ruta personal: se valida y no sale de aquí. */
export const esquemaDelCatalogo = z.strictObject({
  schema_version: z.literal('2.0'),
  title: texto,
  generated_date: fecha,
  root_directory: texto,
  sorted_by: z.literal('year_asc'),
  deduplication_policy: texto,
  id_disambiguation_notes: z.record(idObra, texto),
  summary: z.strictObject({
    total_entries: entero,
    downloaded_files_total_00_17: entero,
    downloaded_files_primary_01_17: entero,
    user_original_files_00: entero,
    unique_sha256_files_total_00_17: entero,
    unique_sha256_files_primary_01_17: entero,
    cross_folder_shared_sha256_groups: entero,
    cross_folder_duplicate_copies: entero,
    commercial_references: entero,
    total_size_bytes_00_17: entero,
    total_size_gib_00_17: z.number().nonnegative(),
    total_size_bytes_01_17: entero,
    total_size_gib_01_17: z.number().nonnegative(),
    unique_sha256_size_bytes_00_17: entero,
    unique_sha256_size_gib_00_17: z.number().nonnegative(),
    standalone_pdf_files: entero,
    standalone_pdf_pages: entero,
    unique_sha256_standalone_pdf_pages: entero,
    embedded_zip_pdf_files: entero,
    embedded_zip_pdf_pages: entero,
    total_verified_pdf_pages: entero,
    year_span: intervalo,
    sha256_integrity_verified_pct: z.number().min(0).max(100),
    counts_by_folder: z.record(idCarpeta, cifrasDeCarpeta),
    counts_by_category: z.record(categoria, entero),
    counts_by_level: z.record(z.enum(NIVELES_DEL_CATALOGO), entero),
    counts_by_decade: recuento,
    counts_by_format: recuento,
    counts_by_language: z.record(z.enum(IDIOMAS), entero),
    counts_by_access_group: z.record(z.enum(GRUPOS_DE_ACCESO), entero),
    counts_by_license_family: z.record(z.enum(FAMILIAS_DE_LICENCIA), entero),
    counts_by_raw_access_type: recuento,
  }),
  prompt_blocks_coverage: z.array(
    z.strictObject({
      block: z.enum(BLOQUES),
      title: texto,
      folders: z.array(idCarpeta),
      downloaded_files: entero,
      unique_sha256_files: entero,
      commercial_references: entero,
      verified_pdf_pages: entero,
      status: z.literal('verified_complete'),
    }),
  ),
  cross_folder_shared_sha256: z.array(
    z.strictObject({
      sha256,
      size_bytes: positivo,
      pdf_pages: positivo.nullable(),
      canonical_id: idObra,
      canonical_local_path: texto,
      copy_count: positivo,
      folders: z.array(idCarpeta),
      copies: z.array(z.strictObject({ id: idObra, folder: idCarpeta, local_path: texto })),
    }),
  ),
  indexes: z.strictObject({
    by_folder: z.record(idCarpeta, z.array(idObra)),
    by_category: z.record(categoria, z.array(idObra)),
    by_decade: z.record(z.string().regex(/^\d{3}0s$/u), z.array(idObra)),
    by_level: z.record(z.enum(NIVELES_DEL_CATALOGO), z.array(idObra)),
    by_reading_track: z.record(idRuta, z.array(idObra)),
    by_hyperedge: z.record(idHiperarista, z.array(idObra)),
  }),
  items: z.array(esquemaDeObra),
});
export type CatalogoOriginal = z.infer<typeof esquemaDelCatalogo>;

/** `GRAFO_RELACIONAL_Y_CRONOLOGIA.json` entero. */
export const esquemaDelGrafo = z.strictObject({
  schema_version: z.literal('2.0'),
  title: texto,
  generated_date: fecha,
  catalog_ref: z.literal('CATALOGO_MAESTRO.json'),
  stats: z.strictObject({
    folder_nodes: entero,
    causal_milestones: entero,
    directed_edges: entero,
    edges_by_type: z.record(z.enum(TIPOS_DEL_ORIGINAL), entero),
    transversal_hyperedges: entero,
    reading_tracks: entero,
    year_span: intervalo,
    unique_referenced_resource_ids: entero,
  }),
  folders: z.array(esquemaDeCarpeta),
  milestones: z.array(esquemaDeHito),
  edges: z.array(esquemaDeArista),
  hyperedges: z.array(esquemaDeHiperarista),
  reading_tracks: z.array(esquemaDeRuta),
});
export type GrafoOriginal = z.infer<typeof esquemaDelGrafo>;

const huella = z.strictObject({ sha256, bytes: entero });

/** `datos/instantanea/sello.json`. */
export const esquemaDelSello = z.strictObject({
  formato: z.literal(1),
  maestros: z.strictObject({
    'CATALOGO_MAESTRO.json': huella,
    'GRAFO_RELACIONAL_Y_CRONOLOGIA.json': huella,
  }),
  archivos: z.record(z.string().regex(/^[a-z]+\.jsonl$/u), z.strictObject({ sha256, lineas: entero })),
});
export type Sello = z.infer<typeof esquemaDelSello>;

/** `datos/correcciones/accesos.json`: el acceso de las obras que el catálogo no basta para decidir. */
export const esquemaDeAccesos = z.record(
  idObra,
  z.strictObject({
    acceso: z.enum(ACCESOS).exclude(['documento-de-origen', 'referencia-comercial']),
    motivo: texto,
  }),
);

/** `datos/correcciones/prerrequisitos.json`: qué es cada prerrequisito dudoso. */
export const esquemaDePrerrequisitos = z.record(
  texto,
  z
    .union([
      z.strictObject({ obra: idObra }),
      z.strictObject({ carpeta: idCarpeta }),
      z.strictObject({ saber: texto }),
    ])
    .transform((destino): Prerrequisito => {
      if ('obra' in destino) return { clase: 'obra', id: destino.obra };
      if ('carpeta' in destino) return { clase: 'carpeta', id: destino.carpeta };
      return { clase: 'saber', texto: destino.saber };
    }),
);

/**
 * `datos/correcciones/grafo.json`: erratas y errores de contenido del grafo. Una fila vale para varios elementos si
 * todos dicen lo mismo y se corrigen por lo mismo: entonces `id` es una lista.
 */
export const esquemaDeCorrecciones = z
  .array(
    z.strictObject({
      id: z.union([texto, z.array(texto).min(2)]),
      campo: texto,
      clase: z.enum(['errata', 'contenido']),
      dice: texto,
      debeDecir: texto,
      motivo: texto,
      fuentes: z.array(idObra),
    }),
  )
  .transform((filas): readonly CorreccionDeContenido[] =>
    filas.flatMap(({ id, ...fila }) => [id].flat().map((uno) => ({ id: uno, ...fila }))),
  );

/** Una fila de `datos/correcciones/catalogo.json`: un campo del catálogo, lo que dice y lo que debe decir. */
const filaDelCatalogo = <
  const C extends readonly [string, ...string[]],
  D extends z.ZodType,
  N extends z.ZodType,
>(
  campos: C,
  dice: D,
  debeDecir: N,
) =>
  z.strictObject({
    id: z.union([idObra, z.array(idObra).min(2)]),
    campo: z.enum(campos),
    dice,
    debeDecir,
    motivo: texto,
    prueba: texto,
  });

const direccionOVacio = z
  .string()
  .refine(
    (valor) => valor === '' || /^https?:\/\/\S+$/u.test(valor),
    'tiene que ser una dirección web o estar vacío',
  );

/**
 * `datos/correcciones/catalogo.json`: lo que el catálogo dice mal de una obra, comprobado en su archivo.
 * Una fila que vale igual para varias obras las nombra en una lista; aquí se reparte, una por obra.
 */
export const esquemaDeCorreccionesDelCatalogo = z
  .array(
    z.discriminatedUnion('campo', [
      filaDelCatalogo(['title', 'license'], texto, texto),
      filaDelCatalogo(['canonical_url'], z.string(), direccionOVacio),
      filaDelCatalogo(['authors'], z.array(texto), z.array(texto).min(1)),
      filaDelCatalogo(['year', 'first_year'], anio, anio),
      filaDelCatalogo(
        ['license_family'],
        z.enum(FAMILIAS_DE_LICENCIA),
        z.enum([...FAMILIAS_DE_LICENCIA, ...FAMILIAS_ANADIDAS]),
      ),
      filaDelCatalogo(['local_path'], texto, z.null()),
    ]),
  )
  .transform((filas) =>
    filas.flatMap((fila) =>
      (typeof fila.id === 'string' ? [fila.id] : fila.id).map((id) => ({ ...fila, id })),
    ),
  ) satisfies z.ZodType<readonly CorreccionDeObra[]>;

/** Un día que ya ha llegado en algún lugar del mundo: quien la abre puede ir por delante de quien la comprueba. */
const diaPasado = z.iso
  .date()
  .refine(
    (dia) => dia <= new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10),
    'todavía no ha llegado',
  );

/**
 * `datos/anadidas/<id>.json`: una obra que el libro cita y la biblioteca no tiene. Son los campos del catálogo, con
 * sus mismas reglas, menos los que describen el documento guardado y su sitio en el grafo.
 */
export const esquemaDeAnadida = esquemaDeObra
  .pick({
    id: true,
    title: true,
    authors: true,
    year: true,
    first_year: true,
    category: true,
    topic_folder: true,
    subtopics: true,
    level: true,
    language: true,
    canonical_url: true,
    access_group: true,
    access_type: true,
    license: true,
    related_ids: true,
    why_essential: true,
    web_ready_summary: true,
  })
  .extend({
    authors: z.array(texto.refine((autor) => autor.trim() !== '', 'está en blanco')).min(1),
    license_family: z.enum([...FAMILIAS_DE_LICENCIA, ...FAMILIAS_ANADIDAS]),
    edition: texto,
    opened: diaPasado,
    chapters: z.array(z.string().regex(PATRON_DE_ID)),
  }) satisfies z.ZodType<ObraAnadida>;

/** `datos/ortografia/grafo.es.json`: elemento → campo original → texto con tildes. */
export const esquemaDeOrtografia = z.record(texto, z.record(texto, texto));

/** Una línea de `datos/textos/obras/<NN>.jsonl`. */
export const esquemaDeFicha = z.strictObject({ id: idObra, resumen: texto, porQueImporta: texto });
