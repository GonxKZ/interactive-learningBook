/**
 * Los elementos de `GRAFO_RELACIONAL_Y_CRONOLOGIA.json` tal como están escritos, con sus nombres en
 * inglés y sus textos sin tildes. Es el formato de la instantánea; la traducción a `Hipergrafo` vive en
 * `traducir.ts`.
 */
import type { Categoria, ObraOriginal } from '../catalogo/original.ts';
import type {
  IdArista,
  IdCarpeta,
  IdHiperarista,
  IdHito,
  IdRecurso,
  IdRuta,
} from '../compartido/identificadores.ts';
import type { TipoDeArista } from './hipergrafo.ts';

/** `[desde, hasta]`, los dos incluidos. */
export type IntervaloOriginal = readonly [number, number];

export interface HitoOriginal {
  readonly id: IdHito;
  readonly year: number;
  readonly era: string;
  readonly evolutionary_arc: string;
  readonly title: string;
  readonly domain_folders: readonly IdCarpeta[];
  readonly resource_ids: readonly IdRecurso[];
  /** Repite la carpeta. El ADR 0003 lo descarta. */
  readonly category: Categoria;
  readonly previous_problem: string;
  readonly mechanism_or_pattern: string;
  readonly what_it_solved: string;
  readonly new_limit_or_cost: string;
  /** Las rutas de sus obras, en el mismo orden. */
  readonly local_paths: readonly string[];
  readonly year_span: IntervaloOriginal;
}

export const CLASES_DE_EXTREMO = ['folder', 'milestone'] as const;
export type ClaseDeExtremo = (typeof CLASES_DE_EXTREMO)[number];

export interface AristaOriginal {
  readonly id: IdArista;
  readonly source: IdHito | IdCarpeta;
  readonly source_type: ClaseDeExtremo;
  readonly target: IdHito | IdCarpeta;
  readonly target_type: ClaseDeExtremo;
  readonly type: TipoDeArista;
  readonly rationale: string;
}

export interface HiperaristaOriginal {
  readonly id: IdHiperarista;
  readonly title: string;
  readonly theme: string;
  readonly folders: readonly IdCarpeta[];
  readonly folder_count: number;
  readonly landmark_resource_ids: readonly IdRecurso[];
  readonly landmark_count: number;
  readonly landmark_local_paths: readonly string[];
  readonly milestone_ids: readonly IdHito[];
  readonly year_span: IntervaloOriginal;
}

export const DIRECCIONES_DEL_GRAFO = ['bottom_up', 'top_down', 'thematic'] as const;
export type DireccionDelGrafo = (typeof DIRECCIONES_DEL_GRAFO)[number];

export const NIVELES_DE_RUTA = ['intro -> avanzado', 'intermedio -> avanzado'] as const;
export type NivelDeRuta = (typeof NIVELES_DE_RUTA)[number];

export interface RutaOriginal {
  readonly id: IdRuta;
  readonly title: string;
  readonly direction: DireccionDelGrafo;
  readonly level: NivelDeRuta;
  readonly description: string;
  readonly folders: readonly IdCarpeta[];
  readonly resource_ids: readonly IdRecurso[];
  readonly resource_count: number;
  readonly local_paths: readonly string[];
}

export interface CifrasDeCarpeta {
  readonly total_entries: number;
  readonly downloaded_files: number;
  readonly commercial_references: number;
  readonly size_bytes: number;
  readonly standalone_pdf_count: number;
  readonly standalone_pdf_pages: number;
  readonly embedded_zip_pdf_pages: number;
  readonly total_verified_pdf_pages: number;
  readonly year_span: IntervaloOriginal;
  readonly by_category: Readonly<Partial<Record<Categoria, number>>>;
}

export interface CarpetaOriginal {
  readonly id: IdCarpeta;
  readonly title: string;
  readonly pillar: string;
  /** Letras de los bloques del encargo original; la carpeta 00 dice «Transversal A-T». */
  readonly prompt_blocks: readonly string[];
  readonly description: string;
  readonly prerequisites: readonly IdCarpeta[];
  readonly downstream_folders: readonly IdCarpeta[];
  readonly stats: CifrasDeCarpeta;
  readonly entry_point_ids: readonly IdRecurso[];
  readonly hyperedge_ids: readonly IdHiperarista[];
}

/** Todo lo que guarda la instantánea, cada colección ordenada por identificador. */
export interface DatosOriginales {
  readonly obras: readonly ObraOriginal[];
  readonly hitos: readonly HitoOriginal[];
  readonly aristas: readonly AristaOriginal[];
  readonly hiperaristas: readonly HiperaristaOriginal[];
  readonly rutas: readonly RutaOriginal[];
  readonly carpetas: readonly CarpetaOriginal[];
}
