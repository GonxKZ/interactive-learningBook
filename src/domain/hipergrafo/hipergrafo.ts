/** El grafo de ideas: 187 hitos, sus vínculos causales y los quince temas que los atraviesan. */
import type {
  Bloque,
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

/** Una crisis resuelta que dejó otra por resolver. */
export interface Hito {
  readonly id: IdHito;
  readonly anio: number;
  readonly intervalo: Intervalo;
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

export const TIPOS_DE_ARISTA = [
  'prerequisite',
  'historical_influence',
  'problem_to_solution',
  'cross_language_contrast',
  'memory_hardware_link',
  'bottom_up_abstraction',
  'top_down_lowering',
] as const;
export type TipoDeArista = (typeof TIPOS_DE_ARISTA)[number];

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
  readonly intervalo: Intervalo;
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
  readonly bloques: readonly Bloque[];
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
