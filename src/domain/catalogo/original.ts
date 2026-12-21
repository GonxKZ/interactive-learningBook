/**
 * Una obra tal como la describe `CATALOGO_MAESTRO.json`, con sus nombres de campo en inglés.
 *
 * Es el formato de la instantánea (`datos/instantanea/obras.jsonl`): una proyección fiel del catálogo,
 * que solo quita lo que identifica a una persona. La traducción a `Recurso` vive en `traducir.ts`.
 */
import type { IdCarpeta, IdHiperarista, IdHito, IdRecurso, IdRuta } from '../compartido/identificadores.ts';

export const GRUPOS_DE_ACCESO = [
  'open_licensed_book_or_work',
  'author_or_institutional_repo',
  'official_spec_or_docs',
  'commercial_reference',
  'free_authorized_full',
  'user_original_source',
] as const;
export type GrupoDeAcceso = (typeof GRUPOS_DE_ACCESO)[number];

export const CATEGORIAS = ['paper', 'especificacion', 'libro', 'guia_curso', 'referencia_comercial'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const NIVELES_DEL_CATALOGO = ['intro', 'intermedio', 'avanzado', 'referencia'] as const;
export type NivelDelCatalogo = (typeof NIVELES_DEL_CATALOGO)[number];

export const IDIOMAS = ['en', 'es'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const FAMILIAS_DE_LICENCIA = [
  'Apache-2.0',
  'Author-Authorized Free Distribution',
  'BSD / ISC',
  'CC0 / Public Domain',
  'Creative Commons BY',
  'Creative Commons BY-NC',
  'Creative Commons BY-SA',
  'GNU GPL / GFDL',
  'MIT',
  'MIT / Apache-2.0 Dual',
  'Official Standards / Vendor Docs',
  'Proprietary / Copyrighted (Official Free or Reference)',
] as const;

/**
 * Las que faltan en el catálogo y solo puede poner una corrección. «Otra licencia abierta» reúne las que
 * tienen pocas obras (la de Python, MPL, Boost, W3C…): cuál es lo dice `license`.
 */
export const FAMILIAS_ANADIDAS = ['Creative Commons BY-ND', 'Otra licencia abierta'] as const;

export type FamiliaDeLicencia = (typeof FAMILIAS_DE_LICENCIA)[number] | (typeof FAMILIAS_ANADIDAS)[number];

/** Formatos con los que el catálogo marca una obra sin archivo: está a la venta y solo hay su ficha. */
export const FORMATOS_SIN_ARCHIVO = [
  'book_print',
  'comercial',
  'commercial_book',
  'external',
  'reference_only',
  'referencia_externa',
] as const;

export interface ObraOriginal {
  readonly access_group: GrupoDeAcceso;
  /** Una de las 43 expresiones con que el catálogo dice en qué condiciones se lee. */
  readonly access_type: string;
  readonly authors: readonly string[];
  readonly canonical_url: string;
  readonly category: Categoria;
  /** «1990s». */
  readonly decade: string;
  /** Páginas de los PDF que hay dentro de un archivo comprimido. El ADR 0003 lo descarta. */
  readonly embedded_zip_pdf_pages: number | null;
  readonly first_year: number;
  readonly format: string;
  readonly hyperedge_ids: readonly IdHiperarista[];
  readonly id: IdRecurso;
  /** `false` si es la segunda ficha de un archivo que ya está en otra carpeta. */
  readonly is_canonical_sha_copy: boolean;
  readonly language: Idioma;
  readonly level: NivelDelCatalogo;
  readonly license: string;
  readonly license_family: FamiliaDeLicencia;
  /** Relativa a la raíz de la biblioteca; `null` en las referencias comerciales. */
  readonly local_path: string | null;
  readonly milestone_ids: readonly IdHito[];
  readonly pdf_pages: number | null;
  /** Obras, carpetas, saberes escritos con palabras e identificadores que no existen, todo mezclado. */
  readonly prerequisites: readonly string[];
  /** Puesto en el orden de lectura recomendado dentro de su carpeta. Puede haber empates. */
  readonly reading_order: number;
  readonly reading_tracks: readonly IdRuta[];
  readonly related_folders: readonly IdCarpeta[];
  readonly related_ids: readonly IdRecurso[];
  readonly sha256: string | null;
  readonly shared_in_folders: readonly IdCarpeta[];
  /** Las otras fichas del mismo archivo. */
  readonly shared_sha256_ids: readonly IdRecurso[];
  readonly size_bytes: number | null;
  readonly source_id: string;
  readonly subtopics: readonly string[];
  readonly title: string;
  readonly topic_folder: IdCarpeta;
  readonly verified: boolean;
  readonly web_ready_summary: string;
  readonly why_essential: string;
  readonly year: number;
}
