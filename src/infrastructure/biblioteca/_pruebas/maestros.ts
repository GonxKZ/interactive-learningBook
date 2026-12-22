/**
 * Maestros mínimos que pasan su esquema, para escribirlos en una carpeta temporal y leerlos como si
 * fueran la biblioteca. Las cifras de resumen valen cero: esta parte no las compara con las obras.
 */
import {
  CATEGORIAS,
  FAMILIAS_DE_LICENCIA,
  GRUPOS_DE_ACCESO,
  IDIOMAS,
  NIVELES_DEL_CATALOGO,
} from '#dominio/catalogo/original.ts';
import { CARPETAS } from '#dominio/compartido/identificadores.ts';
import { TIPOS_DEL_ORIGINAL } from '#dominio/hipergrafo/hipergrafo.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';

const ceros = (claves: readonly string[]): Readonly<Record<string, number>> =>
  Object.fromEntries(claves.map((clave) => [clave, 0]));

const vacias = (claves: readonly string[]): Readonly<Record<string, readonly string[]>> =>
  Object.fromEntries(claves.map((clave) => [clave, []]));

const CIFRAS = {
  total_entries: 0,
  downloaded_files: 0,
  commercial_references: 0,
  size_bytes: 0,
  standalone_pdf_count: 0,
  standalone_pdf_pages: 0,
  embedded_zip_pdf_pages: 0,
  total_verified_pdf_pages: 0,
  year_span: [2026, 2026],
  by_category: {},
};

export const CATALOGO_VACIO = {
  schema_version: '2.0',
  title: 'Catálogo de prueba',
  generated_date: '2026-12-16',
  root_directory: '/ruta/que/no/se/publica',
  sorted_by: 'year_asc',
  deduplication_policy: 'Ninguna.',
  id_disambiguation_notes: {},
  summary: {
    total_entries: 0,
    downloaded_files_total_00_17: 0,
    downloaded_files_primary_01_17: 0,
    user_original_files_00: 0,
    unique_sha256_files_total_00_17: 0,
    unique_sha256_files_primary_01_17: 0,
    cross_folder_shared_sha256_groups: 0,
    cross_folder_duplicate_copies: 0,
    commercial_references: 0,
    total_size_bytes_00_17: 0,
    total_size_gib_00_17: 0,
    total_size_bytes_01_17: 0,
    total_size_gib_01_17: 0,
    unique_sha256_size_bytes_00_17: 0,
    unique_sha256_size_gib_00_17: 0,
    standalone_pdf_files: 0,
    standalone_pdf_pages: 0,
    unique_sha256_standalone_pdf_pages: 0,
    embedded_zip_pdf_files: 0,
    embedded_zip_pdf_pages: 0,
    total_verified_pdf_pages: 0,
    year_span: [2026, 2026],
    sha256_integrity_verified_pct: 100,
    counts_by_folder: Object.fromEntries(CARPETAS.map((carpeta) => [carpeta, CIFRAS])),
    counts_by_category: ceros(CATEGORIAS),
    counts_by_level: ceros(NIVELES_DEL_CATALOGO),
    counts_by_decade: {},
    counts_by_format: {},
    counts_by_language: ceros(IDIOMAS),
    counts_by_access_group: ceros(GRUPOS_DE_ACCESO),
    counts_by_license_family: ceros(FAMILIAS_DE_LICENCIA),
    counts_by_raw_access_type: {},
  },
  prompt_blocks_coverage: [],
  cross_folder_shared_sha256: [],
  indexes: {
    by_folder: vacias(CARPETAS),
    by_category: vacias(CATEGORIAS),
    by_decade: {},
    by_level: vacias(NIVELES_DEL_CATALOGO),
    by_reading_track: {},
    by_hyperedge: {},
  },
  items: [],
};

export const GRAFO_VACIO = {
  schema_version: '2.0',
  title: 'Grafo de prueba',
  generated_date: '2026-12-16',
  catalog_ref: 'CATALOGO_MAESTRO.json',
  stats: {
    folder_nodes: 0,
    causal_milestones: 0,
    directed_edges: 0,
    edges_by_type: ceros(TIPOS_DEL_ORIGINAL),
    transversal_hyperedges: 0,
    reading_tracks: 0,
    year_span: [2026, 2026],
    unique_referenced_resource_ids: 0,
  },
  folders: [],
  milestones: [],
  edges: [],
  hyperedges: [],
  reading_tracks: [],
};

/** El texto de los dos maestros con estos datos, como los escribiría quien mantiene la biblioteca. */
export function maestrosDe(datos: DatosOriginales): { readonly catalogo: string; readonly grafo: string } {
  return {
    catalogo: JSON.stringify({ ...CATALOGO_VACIO, items: datos.obras }, null, 2),
    grafo: JSON.stringify(
      {
        ...GRAFO_VACIO,
        folders: datos.carpetas,
        milestones: datos.hitos,
        edges: datos.aristas,
        hyperedges: datos.hiperaristas,
        reading_tracks: datos.rutas,
      },
      null,
      2,
    ),
  };
}
