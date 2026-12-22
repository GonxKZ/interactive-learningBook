/**
 * Obras de prueba: las que citan los términos y el capítulo modelo, copiadas del catálogo maestro con el
 * acceso que les da la regla del ADR 0003. Se retiran cuando la biblioteca abra las de verdad.
 */
import type { Acceso, Nivel, Recurso, TipoDeRecurso } from '#dominio/catalogo/recurso.ts';
import type { IdCarpeta, IdHito } from '#dominio/compartido/identificadores.ts';

interface Ficha {
  readonly id: string;
  readonly titulo: string;
  readonly autores: readonly string[];
  readonly anio: number;
  readonly anioOriginal: number;
  readonly tipo: TipoDeRecurso;
  readonly carpeta: IdCarpeta;
  readonly temas: readonly string[];
  readonly nivel: Nivel;
  readonly url: string;
  readonly archivo: Recurso['archivo'];
  readonly acceso: Acceso;
  readonly licencia: string;
  readonly familiaDeLicencia: string;
  readonly porQueEsencial: string;
  readonly resumen: string;
  readonly hitos?: readonly IdHito[];
}

const obra = ({ hitos = [], ...ficha }: Ficha): Recurso => ({
  ...ficha,
  idioma: 'en',
  copiaDe: null,
  prerrequisitos: [],
  relacionados: [],
  hiperaristas: [],
  hitos,
  rutas: [],
});

export const OBRAS: readonly Recurso[] = [
  obra({
    id: '05-1960-naur-backus-report-algol60',
    titulo: 'Report on the Algorithmic Language ALGOL 60 (CACM May 1960)',
    autores: [
      'Peter Naur (ed.)',
      'J. W. Backus',
      'F. L. Bauer',
      'J. Green',
      'C. Katz',
      'J. McCarthy',
      'A. J. Perlis',
      'H. Rutishauser',
      'K. Samelson',
      'B. Vauquois',
      'J. H. Wegstein',
      'A. van Wijngaarden',
      'M. Woodger',
    ],
    anio: 1960,
    anioOriginal: 1960,
    tipo: 'especificacion',
    carpeta: '05_historia_y_evolucion_de_lenguajes',
    temas: ['ALGOL 60', 'BNF', 'bloques léxicos', 'recursión', 'paso por nombre'],
    nivel: 'intermedio',
    url: 'https://www.softwarepreservation.org/projects/ALGOL/report/Algol60_report_CACM_1960_June.pdf',
    archivo: {
      ruta: '05_historia_y_evolucion_de_lenguajes/especificaciones_y_manuales/1960_naur_backus_report_algol60.pdf',
      sha256: 'c59127966dfa7507a86c2bd09ea85b7df299ddb4d1c5271ba880481eac57ae63',
      bytes: 1_184_099,
      formato: 'pdf',
      paginas: 16,
    },
    acceso: 'copia-autorizada',
    licencia: 'Software Preservation Group (facsímil histórico CACM 3(5), mayo 1960)',
    familiaDeLicencia: 'Author-Authorized Free Distribution',
    porQueEsencial:
      'Informe original de 1960 de ALGOL 60 que introdujo la notación BNF y la estructura de bloques léxicos.',
    resumen:
      'Documento primario de Peter Naur (ed.), J. W. Backus, F. L. Bauer et al. (1960): «Report on the Algorithmic Language ALGOL 60 (CACM May 1960)». Informe original de 1960 de ALGOL 60 que introdujo la notación BNF y la estructura de bloques léxicos.',
    hitos: ['ms-1960-algol60-bnf-blocks'],
  }),
  obra({
    id: '04-especificacion-2024-wg14-c23-n3220',
    titulo: 'ISO/IEC 9899:2024 Working Draft N3220 (C23 Final Draft)',
    autores: ['ISO/IEC JTC1/SC22/WG14'],
    anio: 2024,
    anioOriginal: 2024,
    tipo: 'especificacion',
    carpeta: '04_ontologia_y_gestion_de_memoria',
    temas: ['c23', 'nullptr', 'ckd_mul', 'realloc-zero-ub', 'object-model', 'effective-type', 'alignment'],
    nivel: 'consulta',
    url: 'https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf',
    archivo: {
      ruta: '04_ontologia_y_gestion_de_memoria/especificaciones_y_manuales/2024_wg14_n3220_c23_final_working_draft.pdf',
      sha256: 'bccd974cd9d0227c282c9557e12e29c90df115b403ea4269f58d69661acfc113',
      bytes: 4_045_695,
      formato: 'pdf',
      paginas: 759,
    },
    acceso: 'borrador-de-norma',
    licencia: 'WG14 public working draft (N3220)',
    familiaDeLicencia: 'Official Standards / Vendor Docs',
    porQueEsencial:
      'En 7.24.3 está el contrato de las funciones de memoria de C23, con dos nuevas, `free_sized` y `free_aligned_sized`, que reciben el tamaño pedido. En 7.24.9.1, `memalignment` dice qué alineación cumple una dirección.',
    resumen:
      'Borrador de trabajo con el texto de C23, la norma ISO/IEC 9899:2024, con el que arrancó el ciclo de C2y. Desde la reunión de enero de 2024 solo anota un cambio, editorial, en una nota al pie del anexo K.',
  }),
  obra({
    id: '07-spec-2023-wg21-cpp23-n4950',
    titulo: 'ISO/IEC 14882:2024 (C++23) — Final Public Working Draft N4950',
    autores: ['ISO/IEC JTC1/SC22/WG21', 'Thomas Köppe (Editor)'],
    anio: 2023,
    anioOriginal: 2023,
    tipo: 'especificacion',
    carpeta: '07_c_y_cpp_estandares_y_modelo_de_objetos',
    temas: ['cpp23', 'estandar_cpp', 'deducing_this', 'std_expected', 'if_consteval', 'mdspan'],
    nivel: 'consulta',
    url: 'https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2023/n4950.pdf',
    archivo: {
      ruta: '07_c_y_cpp_estandares_y_modelo_de_objetos/especificaciones_y_manuales/2023_wg21_cpp23_n4950.pdf',
      sha256: '2a2fdee7eb4271263451468ff689d6fd3bbb377d7c6e45375796badfb60d50a2',
      bytes: 8_043_551,
      formato: 'pdf',
      paginas: 2134,
    },
    acceso: 'borrador-de-norma',
    licencia: 'ISO/IEC JTC1/SC22/WG21 public working draft',
    familiaDeLicencia: 'Official Standards / Vendor Docs',
    porQueEsencial: 'Borrador público final de C++23 (2.134 páginas, publicado como ISO/IEC 14882:2024).',
    resumen:
      'Borrador público final de C++23 (N4950, norma vigente ISO/IEC 14882:2024). Incluye `deducing this`, `std::expected`, `if consteval`, `std::start_lifetime_as`, `std::mdspan` e `import std;`.',
  }),
  obra({
    id: '05-1967-richards-bcpl-reference-manual-mac-m-352',
    titulo: 'The BCPL Reference Manual (MIT Project MAC Memo M-352)',
    autores: ['Martin Richards'],
    anio: 1967,
    anioOriginal: 1967,
    tipo: 'especificacion',
    carpeta: '05_historia_y_evolucion_de_lenguajes',
    temas: ['BCPL', 'Project MAC', 'lenguaje sin tipos', 'antecedente directo de B y C'],
    nivel: 'intermedio',
    url: 'https://www.nokia.com/bell-labs/about/dennis-m-ritchie/bcpl.pdf',
    archivo: {
      ruta: '05_historia_y_evolucion_de_lenguajes/especificaciones_y_manuales/1967_richards_bcpl_reference_manual_mac_m_352.pdf',
      sha256: '1b30af6198a62999c94bbd3d8f27ea5747aee2df11a70702c210fff0eb16ca6b',
      bytes: 41_830,
      formato: 'pdf',
      paginas: 27,
    },
    acceso: 'copia-autorizada',
    licencia: 'Archivo histórico de Dennis Ritchie / Software Preservation Group',
    familiaDeLicencia: 'Author-Authorized Free Distribution',
    porQueEsencial:
      'Fuente primaria clave sobre BCPL, Project MAC, lenguaje sin tipos, antecedente directo de B y C.',
    resumen:
      'Documento primario de Martin Richards (1967): «The BCPL Reference Manual (MIT Project MAC Memo M-352)». Fuente primaria clave sobre BCPL, Project MAC, lenguaje sin tipos, antecedente directo de B y C.',
    hitos: ['ms-1967-bcpl-systems-portability'],
  }),
  obra({
    id: '05-1979-mccarthy-hopl1-history-of-lisp',
    titulo: 'History of Lisp',
    autores: ['John McCarthy'],
    anio: 1979,
    anioOriginal: 1978,
    tipo: 'articulo',
    carpeta: '05_historia_y_evolucion_de_lenguajes',
    temas: ['Lisp', 'eval', 'Steve Russell', 'IBM 704', 'car/cdr'],
    nivel: 'introductorio',
    url: 'http://jmc.stanford.edu/articles/lisp/lisp.pdf',
    archivo: {
      ruta: '05_historia_y_evolucion_de_lenguajes/papers/1979_mccarthy_hopl1_history_of_lisp.pdf',
      sha256: '490cff8aea68eeb8633bb8c2660d32082b6f88e7ad890eda85eb11949ca48665',
      bytes: 157_211,
      formato: 'pdf',
      paginas: 19,
    },
    acceso: 'copia-autorizada',
    licencia: 'Versión del autor (Stanford; HOPL I)',
    familiaDeLicencia: 'Author-Authorized Free Distribution',
    porQueEsencial:
      'Relato histórico del propio McCarthy, incluyendo cómo Steve Russell implementó eval a mano transformando una notación teórica en lenguaje ejecutable.',
    resumen:
      'Documento primario de John McCarthy (1979): «History of Lisp». Relato histórico del propio McCarthy, incluyendo cómo Steve Russell implementó eval a mano transformando una notación teórica en lenguaje ejecutable.',
    hitos: ['ms-1960-mccarthy-lisp-gc'],
  }),
  obra({
    id: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    titulo: 'The Development of the C Language (PDF)',
    autores: ['Dennis M. Ritchie'],
    anio: 1993,
    anioOriginal: 1993,
    tipo: 'articulo',
    carpeta: '05_historia_y_evolucion_de_lenguajes',
    temas: ['BCPL', 'B', 'C', 'Unix', 'ANSI C'],
    nivel: 'introductorio',
    url: 'https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.pdf',
    archivo: {
      ruta: '05_historia_y_evolucion_de_lenguajes/papers/1993_ritchie_hopl2_development_of_c_language.pdf',
      sha256: 'c6641f097795aed588520dcc54f239aaa593eea72a8203a444fbdbb5dd66a9ff',
      bytes: 64_926,
      formato: 'pdf',
      paginas: 16,
    },
    acceso: 'copia-autorizada',
    licencia: 'Versión PDF en Nokia Bell Labs (HOPL II)',
    familiaDeLicencia: 'Author-Authorized Free Distribution',
    porQueEsencial: 'Versión PDF imprimible del artículo HOPL II de Dennis Ritchie.',
    resumen:
      'Documento primario de Dennis M. Ritchie (1993): «The Development of the C Language (PDF)». Versión PDF imprimible del artículo HOPL II de Dennis Ritchie.',
  }),
  obra({
    id: '09-2026-python-executionmodel',
    titulo: 'Python 3 Reference: Execution Model',
    autores: ['Python Software Foundation'],
    anio: 2026,
    anioOriginal: 1995,
    tipo: 'especificacion',
    carpeta: '09_paradigmas_java_gc_y_python',
    temas: ['python', 'scoping', 'closures', 'binding'],
    nivel: 'intermedio',
    url: 'https://docs.python.org/3/reference/executionmodel.html',
    archivo: {
      ruta: '09_paradigmas_java_gc_y_python/especificaciones_y_manuales/python/2026_python_executionmodel.html',
      sha256: '1bfb2d2e9f21a4bfb6d26ac5585d0a59a31fadb666debedb6d678f10c32e687b',
      bytes: 63_374,
      formato: 'html',
      paginas: null,
    },
    acceso: 'documentacion-oficial',
    licencia: 'PSF License Version 2',
    familiaDeLicencia: 'Official Standards / Vendor Docs',
    porQueEsencial:
      'Reglas normativas de ámbitos léxicos, ligadura de nombres, variables libres y clausuras en Python.',
    resumen:
      'Explica formalmente los bloques de código, resolución de nombres (LEGB), variables libres capturadas en celdas y excepciones en el modelo de ejecución de Python 3.',
  }),
  obra({
    id: '10-2017-rfc-2094-nll',
    titulo: 'Rust RFC 2094: Non-Lexical Lifetimes (NLL)',
    autores: ['Niko Matsakis', 'Paul Faria', 'Jonathan Turner'],
    anio: 2017,
    anioOriginal: 2017,
    tipo: 'especificacion',
    carpeta: '10_rust_ownership_y_seguridad_de_memoria',
    temas: ['rust', 'nll', 'mir', 'borrow-checker', 'lifetimes'],
    nivel: 'avanzado',
    url: 'https://github.com/rust-lang/rfcs/blob/master/text/2094-nll.md',
    archivo: {
      ruta: '10_rust_ownership_y_seguridad_de_memoria/especificaciones_y_manuales/rfcs/2017_rfc_2094_nll.md',
      sha256: '740f1596f8db28f94a13ba2ee82272720e9964cf19d0f1ec767dbd640ecf0619',
      bytes: 83_822,
      formato: 'md',
      paginas: null,
    },
    acceso: 'obra-abierta',
    licencia: 'MIT / Apache-2.0 (Rust RFCs)',
    familiaDeLicencia: 'MIT / Apache-2.0 Dual',
    porQueEsencial:
      'Revolucionó el borrow checker de Rust (edición 2018) haciendo que los préstamos vivan sobre puntos del CFG en MIR y no sobre bloques léxicos.',
    resumen:
      'Especificación completa de Non-Lexical Lifetimes en MIR: análisis de vivacidad, restricciones de regiones y los cuatro casos problema (incluyendo el caso #3 que motivó Polonius).',
  }),
  obra({
    id: '17-2026-nvidia-cuda-programming-guide-13-5',
    titulo: 'NVIDIA CUDA Programming Guide (Release 13.5, Oct 2026)',
    autores: ['NVIDIA Corporation'],
    anio: 2026,
    anioOriginal: 2007,
    tipo: 'especificacion',
    carpeta: '17_gpu_cuda_y_computacion_heterogenea',
    temas: ['cuda-13-5', 'modelo-ejecucion', 'memoria', 'streams', 'cuda-graphs', 'compute-capabilities'],
    nivel: 'consulta',
    url: 'https://docs.nvidia.com/cuda/cuda-programming-guide/pdf/cuda-programming-guide.pdf',
    archivo: {
      ruta: '17_gpu_cuda_y_computacion_heterogenea/especificaciones_y_manuales/2026_nvidia_cuda_programming_guide_13_5.pdf',
      sha256: 'b18264f6a4b094b1e9374318bd1afe972e18a6e47b22a8478c08eee4121ec4e9',
      bytes: 12_784_076,
      formato: 'pdf',
      paginas: 770,
    },
    acceso: 'copia-autorizada',
    licencia: 'NVIDIA Documentation License (Free Public Official Manual)',
    familiaDeLicencia: 'Official Standards / Vendor Docs',
    porQueEsencial:
      'Fuente normativa primaria y completa de la plataforma CUDA 13.5: arquitectura de programación, clusters, TMA, Cluster Launch Control, tablas de Compute Capability 7.x–12.x y restricciones de C++23 en dispositivo.',
    resumen:
      'Manual normativo oficial de NVIDIA para CUDA 13.5 (edición reestructurada de 2026). Es la referencia definitiva sobre semántica del lenguaje, memoria, streams, grafos, compatibilidad binaria (baseline/family/arch) y restricciones reales de ISO C++ en GPU.',
  }),
  obra({
    id: 'com-1988-kernighan-ritchie-c-2ed',
    titulo: 'The C Programming Language (2nd Edition, ANSI C)',
    autores: ['Brian W. Kernighan', 'Dennis M. Ritchie'],
    anio: 1988,
    anioOriginal: 1978,
    tipo: 'comercial',
    carpeta: '05_historia_y_evolucion_de_lenguajes',
    temas: [],
    nivel: 'introductorio',
    url: 'https://www.pearson.com/en-us/subject-catalog/p/c-programming-language/P200000009096',
    archivo: null,
    acceso: 'referencia-comercial',
    licencia: 'Comercial (Prentice Hall / Pearson; ISBN 978-0131103627)',
    familiaDeLicencia: 'Proprietary / Copyrighted (Official Free or Reference)',
    porQueEsencial:
      'Manual canónico escrito por el creador de C y Brian Kernighan; referencia histórica de ANSI C89.',
    resumen:
      'Obra clásica comercial de Kernighan y Ritchie que definió el estilo y la presentación canónica de ANSI C. Se cataloga únicamente como referencia editorial junto a las fuentes primarias gratuitas de Dennis Ritchie.',
  }),
];
