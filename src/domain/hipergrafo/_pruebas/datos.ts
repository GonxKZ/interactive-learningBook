/**
 * Una biblioteca de juguete, pequeña y coherente en todos los sentidos: seis obras en tres carpetas,
 * dos hitos, dos aristas, una hiperarista y una ruta. Cada prueba de corrupción parte de aquí y estropea
 * una sola cosa, así que el único defecto que puede aparecer es el que la prueba provoca.
 */
import type { ObraOriginal } from '../../catalogo/original.ts';
import type {
  AristaOriginal,
  CarpetaOriginal,
  DatosOriginales,
  HiperaristaOriginal,
  HitoOriginal,
  RutaOriginal,
} from '../original.ts';

export const SHA_A = 'a'.repeat(64);
export const SHA_B = 'b'.repeat(64);
export const SHA_C = 'c'.repeat(64);
export const SHA_D = 'd'.repeat(64);

const base = {
  authors: ['Ada Pérez'],
  canonical_url: 'https://example.org/obra',
  embedded_zip_pdf_pages: null,
  hyperedge_ids: [],
  is_canonical_sha_copy: true,
  language: 'en',
  level: 'intermedio',
  milestone_ids: [],
  prerequisites: [],
  reading_order: 1,
  reading_tracks: [],
  related_folders: [],
  related_ids: [],
  shared_sha256_ids: [],
  subtopics: ['prueba'],
  verified: true,
  web_ready_summary: 'Resumen del catálogo.',
  why_essential: 'Por qué la eligió el catálogo.',
} as const;

export const ORIGEN: ObraOriginal = {
  ...base,
  id: 'origen-a',
  source_id: 'origen-a',
  title: 'Encargo de partida',
  authors: [],
  canonical_url: '',
  access_group: 'user_original_source',
  access_type: 'archivo_local_usuario_original',
  category: 'especificacion',
  decade: '2020s',
  year: 2026,
  first_year: 2026,
  format: 'md',
  language: 'es',
  level: 'referencia',
  license: 'Documento del usuario',
  license_family: 'Proprietary / Copyrighted (Official Free or Reference)',
  local_path: '00_fuentes_origen/encargo.md',
  sha256: SHA_A,
  size_bytes: 100,
  pdf_pages: null,
  shared_in_folders: ['00_fuentes_origen'],
  topic_folder: '00_fuentes_origen',
  milestone_ids: ['ms-2026-origen'],
};

export const ABIERTO: ObraOriginal = {
  ...base,
  id: 'libro-abierto',
  source_id: 'libro-abierto',
  title: 'Un libro abierto',
  access_group: 'open_licensed_book_or_work',
  access_type: 'libro_abierto_con_licencia',
  category: 'libro',
  decade: '1990s',
  year: 1990,
  first_year: 1985,
  format: 'pdf',
  license: 'CC BY 4.0',
  license_family: 'Creative Commons BY',
  local_path: '01_fundamentos_calculo_y_maquina/libros/abierto.pdf',
  sha256: SHA_B,
  size_bytes: 2000,
  pdf_pages: 10,
  shared_in_folders: ['01_fundamentos_calculo_y_maquina', '07_c_y_cpp_estandares_y_modelo_de_objetos'],
  shared_sha256_ids: ['libro-abierto-copia'],
  topic_folder: '01_fundamentos_calculo_y_maquina',
  milestone_ids: ['ms-1990-abierto'],
  hyperedge_ids: ['he-tema'],
  reading_tracks: ['track-01-prueba'],
  related_ids: ['norma-c'],
  related_folders: ['07_c_y_cpp_estandares_y_modelo_de_objetos'],
  prerequisites: ['c_basico', 'Algo de aritmética'],
};

export const COPIA: ObraOriginal = {
  ...base,
  id: 'libro-abierto-copia',
  source_id: 'libro-abierto',
  title: 'Un libro abierto',
  access_group: 'author_or_institutional_repo',
  access_type: 'version_autor_o_repositorio_institucional',
  category: 'libro',
  decade: '1990s',
  year: 1990,
  first_year: 1985,
  format: 'pdf',
  license: 'Copyright del autor',
  license_family: 'Proprietary / Copyrighted (Official Free or Reference)',
  local_path: '07_c_y_cpp_estandares_y_modelo_de_objetos/libros/abierto.pdf',
  sha256: SHA_B,
  size_bytes: 2000,
  pdf_pages: 10,
  is_canonical_sha_copy: false,
  shared_in_folders: ['01_fundamentos_calculo_y_maquina', '07_c_y_cpp_estandares_y_modelo_de_objetos'],
  shared_sha256_ids: ['libro-abierto'],
  topic_folder: '07_c_y_cpp_estandares_y_modelo_de_objetos',
  prerequisites: ['libro-abierto-c'],
};

export const NORMA: ObraOriginal = {
  ...base,
  id: 'norma-c',
  source_id: 'norma-c',
  title: 'Borrador de la norma de C',
  access_group: 'official_spec_or_docs',
  access_type: 'borrador_estandar_publico',
  category: 'especificacion',
  decade: '2010s',
  year: 2011,
  first_year: 2011,
  format: 'pdf',
  level: 'referencia',
  license: 'ISO/IEC JTC1/SC22/WG14',
  license_family: 'Official Standards / Vendor Docs',
  local_path: '07_c_y_cpp_estandares_y_modelo_de_objetos/normas/n1570.pdf',
  sha256: SHA_C,
  size_bytes: 3000,
  pdf_pages: 700,
  shared_in_folders: ['07_c_y_cpp_estandares_y_modelo_de_objetos'],
  topic_folder: '07_c_y_cpp_estandares_y_modelo_de_objetos',
  related_ids: ['libro-abierto'],
  prerequisites: ['libro-abierto', '01_fundamentos_calculo_y_maquina'],
};

export const COMERCIAL: ObraOriginal = {
  ...base,
  id: 'comercial-x',
  source_id: 'comercial-x',
  title: 'Un libro a la venta',
  access_group: 'commercial_reference',
  access_type: 'referencia_comercial',
  category: 'referencia_comercial',
  decade: '2020s',
  year: 2020,
  first_year: 2020,
  format: 'commercial_book',
  license: 'Copyright de la editorial',
  license_family: 'Proprietary / Copyrighted (Official Free or Reference)',
  local_path: null,
  sha256: null,
  size_bytes: null,
  pdf_pages: null,
  shared_in_folders: [],
  topic_folder: '07_c_y_cpp_estandares_y_modelo_de_objetos',
};

export const PARCIAL: ObraOriginal = {
  ...base,
  id: 'parcial-y',
  source_id: 'parcial-y',
  title: 'Un curso con muestras gratis',
  access_group: 'author_or_institutional_repo',
  access_type: 'parcial_gratuito',
  category: 'guia_curso',
  decade: '2000s',
  year: 2005,
  first_year: 2005,
  format: 'html',
  level: 'intro',
  license: 'Copyright del autor',
  license_family: 'MIT',
  local_path: '01_fundamentos_calculo_y_maquina/cursos/parcial.html',
  sha256: SHA_D,
  size_bytes: 400,
  pdf_pages: null,
  shared_in_folders: ['01_fundamentos_calculo_y_maquina'],
  topic_folder: '01_fundamentos_calculo_y_maquina',
};

export const HITO_ABIERTO: HitoOriginal = {
  id: 'ms-1990-abierto',
  year: 1990,
  era: '1980-1999: Sistemas modernos',
  evolutionary_arc: 'Libros abiertos',
  title: 'Un libro que se puede compartir',
  domain_folders: ['01_fundamentos_calculo_y_maquina'],
  resource_ids: ['libro-abierto'],
  category: 'libro',
  previous_problem: 'Los libros no se podian compartir',
  mechanism_or_pattern: 'Licencia abierta',
  what_it_solved: 'Cualquiera puede leerlo',
  new_limit_or_cost: 'Hay que citar al autor',
  local_paths: ['01_fundamentos_calculo_y_maquina/libros/abierto.pdf'],
  year_span: [1990, 1990],
};

export const HITO_ORIGEN: HitoOriginal = {
  id: 'ms-2026-origen',
  year: 2026,
  era: '2015-2026: Era GPU',
  evolutionary_arc: 'Origen del proyecto',
  title: 'El encargo',
  domain_folders: ['00_fuentes_origen'],
  resource_ids: ['origen-a'],
  category: 'especificacion',
  previous_problem: 'No habia libro',
  mechanism_or_pattern: 'Un encargo escrito',
  what_it_solved: 'Fijo los requisitos',
  new_limit_or_cost: 'Hay que cumplirlos',
  local_paths: ['00_fuentes_origen/encargo.md'],
  year_span: [2026, 2026],
};

export const ARISTA_COMPUESTA: AristaOriginal = {
  id: 'e-001',
  source: 'ms-1990-abierto',
  source_type: 'milestone',
  target: 'ms-2026-origen',
  target_type: 'milestone',
  type: 'problem_to_solution',
  rationale: '[Libros abiertos] Hay que citar al autor -> Un encargo escrito',
};

export const ARISTA_DE_CARPETA: AristaOriginal = {
  id: 'e-002',
  source: '01_fundamentos_calculo_y_maquina',
  source_type: 'folder',
  target: 'ms-1990-abierto',
  target_type: 'milestone',
  type: 'prerequisite',
  rationale: 'La aritmetica va antes',
};

export const HIPERARISTA: HiperaristaOriginal = {
  id: 'he-tema',
  title: 'Un tema transversal',
  theme: 'Lo que cruza carpetas',
  folders: ['01_fundamentos_calculo_y_maquina'],
  folder_count: 1,
  landmark_resource_ids: ['libro-abierto'],
  landmark_count: 1,
  landmark_local_paths: ['01_fundamentos_calculo_y_maquina/libros/abierto.pdf'],
  milestone_ids: ['ms-1990-abierto'],
  year_span: [1990, 1990],
};

export const RUTA: RutaOriginal = {
  id: 'track-01-prueba',
  title: 'Ruta 1: de abajo arriba',
  direction: 'bottom_up',
  level: 'intro -> avanzado',
  description: 'Una ruta de prueba',
  folders: ['01_fundamentos_calculo_y_maquina'],
  resource_ids: ['libro-abierto'],
  resource_count: 1,
  local_paths: ['01_fundamentos_calculo_y_maquina/libros/abierto.pdf'],
};

const cifras = {
  embedded_zip_pdf_pages: 0,
} as const;

export const CARPETA_00: CarpetaOriginal = {
  id: '00_fuentes_origen',
  title: 'Fuentes de origen',
  pillar: 'integrator',
  prompt_blocks: ['Transversal A-T'],
  description: 'Los documentos de partida',
  prerequisites: [],
  downstream_folders: ['01_fundamentos_calculo_y_maquina'],
  stats: {
    ...cifras,
    total_entries: 1,
    downloaded_files: 1,
    commercial_references: 0,
    size_bytes: 100,
    standalone_pdf_count: 0,
    standalone_pdf_pages: 0,
    total_verified_pdf_pages: 0,
    year_span: [2026, 2026],
    by_category: { especificacion: 1 },
  },
  entry_point_ids: ['origen-a'],
  hyperedge_ids: [],
};

export const CARPETA_01: CarpetaOriginal = {
  id: '01_fundamentos_calculo_y_maquina',
  title: 'Fundamentos de calculo',
  pillar: 'arch-hw',
  prompt_blocks: ['A'],
  description: 'Computabilidad y aritmetica',
  prerequisites: [],
  downstream_folders: ['07_c_y_cpp_estandares_y_modelo_de_objetos'],
  stats: {
    ...cifras,
    total_entries: 2,
    downloaded_files: 2,
    commercial_references: 0,
    size_bytes: 2400,
    standalone_pdf_count: 1,
    standalone_pdf_pages: 10,
    total_verified_pdf_pages: 10,
    year_span: [1990, 2005],
    by_category: { guia_curso: 1, libro: 1 },
  },
  entry_point_ids: ['libro-abierto'],
  hyperedge_ids: ['he-tema'],
};

export const CARPETA_07: CarpetaOriginal = {
  id: '07_c_y_cpp_estandares_y_modelo_de_objetos',
  title: 'C y C++',
  pillar: 'cpp-core',
  prompt_blocks: ['G', 'I'],
  description: 'Normas y modelo de objetos',
  prerequisites: ['01_fundamentos_calculo_y_maquina'],
  downstream_folders: [],
  stats: {
    ...cifras,
    total_entries: 3,
    downloaded_files: 2,
    commercial_references: 1,
    size_bytes: 5000,
    standalone_pdf_count: 2,
    standalone_pdf_pages: 710,
    total_verified_pdf_pages: 710,
    year_span: [1990, 2020],
    by_category: { especificacion: 1, libro: 1, referencia_comercial: 1 },
  },
  entry_point_ids: ['norma-c'],
  hyperedge_ids: [],
};

/** Ordenadas por identificador, como en la instantánea. */
export const DATOS: DatosOriginales = {
  obras: [COMERCIAL, ABIERTO, COPIA, NORMA, ORIGEN, PARCIAL],
  hitos: [HITO_ABIERTO, HITO_ORIGEN],
  aristas: [ARISTA_COMPUESTA, ARISTA_DE_CARPETA],
  hiperaristas: [HIPERARISTA],
  rutas: [RUTA],
  carpetas: [CARPETA_00, CARPETA_01, CARPETA_07],
};

/** Los mismos datos con una obra cambiada. */
export function conObra(id: string, cambios: Partial<ObraOriginal>): DatosOriginales {
  return { ...DATOS, obras: DATOS.obras.map((obra) => (obra.id === id ? { ...obra, ...cambios } : obra)) };
}

export function conHito(id: string, cambios: Partial<HitoOriginal>): DatosOriginales {
  return { ...DATOS, hitos: DATOS.hitos.map((hito) => (hito.id === id ? { ...hito, ...cambios } : hito)) };
}

export function conArista(id: string, cambios: Partial<AristaOriginal>): DatosOriginales {
  return {
    ...DATOS,
    aristas: DATOS.aristas.map((arista) => (arista.id === id ? { ...arista, ...cambios } : arista)),
  };
}

export function conHiperarista(cambios: Partial<HiperaristaOriginal>): DatosOriginales {
  return { ...DATOS, hiperaristas: [{ ...HIPERARISTA, ...cambios }] };
}

export function conRuta(cambios: Partial<RutaOriginal>): DatosOriginales {
  return { ...DATOS, rutas: [{ ...RUTA, ...cambios }] };
}

export function conCarpeta(id: string, cambios: Partial<CarpetaOriginal>): DatosOriginales {
  return {
    ...DATOS,
    carpetas: DATOS.carpetas.map((carpeta) => (carpeta.id === id ? { ...carpeta, ...cambios } : carpeta)),
  };
}
