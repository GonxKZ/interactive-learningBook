/** El grafo de ideas: 187 hitos, sus vínculos causales y los quince temas que los atraviesan. */
import type {
  Bloque,
  Cita,
  IdArista,
  IdCarpeta,
  IdHiperarista,
  IdHito,
  IdRecurso,
  IdRuta,
} from '../compartido/identificadores.ts';

export interface Intervalo {
  readonly desde: number;
  readonly hasta: number;
}

/**
 * Los cuatro momentos de una idea. Casi nunca coinciden: Dennis Ritchie terminó C en 1972 y la norma es
 * de 1989. Contarlos como si fueran uno convierte la historia en una fila de inventores solitarios.
 */
export const MOMENTOS = ['invencion', 'implementacion', 'norma', 'popularizacion'] as const;
export type Momento = (typeof MOMENTOS)[number];

export interface FechaDocumentada {
  readonly anio: number;
  /** Qué ocurrió exactamente ese año, quién lo hizo y dónde. */
  readonly que: string;
  readonly cita: Cita;
}

/** Una crisis resuelta que dejó otra por resolver. */
export interface Hito {
  readonly id: IdHito;
  /** Año con el que se sitúa en la línea temporal. */
  readonly anio: number;
  /**
   * Años de publicación de las obras que lo documentan, del más antiguo al más reciente. No dice cuándo
   * ocurrió: a C lo documentan obras de 1991 a 2000.
   */
  readonly aniosDeSusFuentes: Intervalo;
  /** Las que hemos podido documentar. */
  readonly fechas: Readonly<Partial<Record<Momento, FechaDocumentada>>>;
  readonly titulo: string;
  readonly era: string;
  readonly arco: string;
  readonly carpetas: readonly IdCarpeta[];
  readonly recursos: readonly IdRecurso[];
  readonly problemaPrevio: string;
  readonly mecanismo: string;
  readonly queResolvio: string;
  readonly nuevoLimite: string;
}

/** Los tipos con los que está escrito el grafo de la biblioteca. */
export const TIPOS_DEL_ORIGINAL = [
  'prerequisite',
  'historical_influence',
  'problem_to_solution',
  'cross_language_contrast',
  'memory_hardware_link',
  'bottom_up_abstraction',
  'top_down_lowering',
] as const;
/**
 * Y uno más, que solo pone `datos/correcciones/grafo.json`: `related_topic` une dos hitos del mismo tema sin decir
 * que uno salga del otro.
 */
export const TIPOS_DE_ARISTA = [...TIPOS_DEL_ORIGINAL, 'related_topic'] as const;
export type TipoDeArista = (typeof TIPOS_DE_ARISTA)[number];

export const esTipoDeArista = (valor: string): valor is TipoDeArista =>
  TIPOS_DE_ARISTA.some((tipo) => tipo === valor);

export interface Arista {
  readonly id: IdArista;
  readonly tipo: TipoDeArista;
  readonly desde: IdHito | IdCarpeta;
  readonly hacia: IdHito | IdCarpeta;
  readonly porQue: string;
}

export interface Hiperarista {
  readonly id: IdHiperarista;
  readonly titulo: string;
  readonly tema: string;
  readonly aniosDeSusFuentes: Intervalo;
  readonly carpetas: readonly IdCarpeta[];
  readonly recursos: readonly IdRecurso[];
  readonly hitos: readonly IdHito[];
}

export interface Ruta {
  readonly id: IdRuta;
  readonly titulo: string;
  readonly direccion: 'ascendente' | 'descendente' | 'tematica';
  readonly nivel: string;
  readonly descripcion: string;
  readonly carpetas: readonly IdCarpeta[];
  readonly recursos: readonly IdRecurso[];
}

export interface Carpeta {
  readonly id: IdCarpeta;
  readonly titulo: string;
  readonly pilar: string;
  readonly descripcion: string;
  /** Los documentos de origen hablan de todos. */
  readonly bloques: readonly Bloque[] | 'todos';
  readonly prerrequisitos: readonly IdCarpeta[];
  readonly continuaEn: readonly IdCarpeta[];
  readonly hiperaristas: readonly IdHiperarista[];
  readonly entradas: readonly IdRecurso[];
}

export interface Hipergrafo {
  readonly hitos: readonly Hito[];
  readonly aristas: readonly Arista[];
  readonly hiperaristas: readonly Hiperarista[];
  readonly rutas: readonly Ruta[];
  readonly carpetas: readonly Carpeta[];
}
