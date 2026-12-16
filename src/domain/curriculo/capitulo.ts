/**
 * El plan curricular: qué capítulos existen, qué se comprometen a explicar y de qué dependen.
 */
import type {
  Bloque,
  IdCapitulo,
  IdCarpeta,
  IdHito,
  IdInstrumento,
  IdLaboratorio,
  IdLamina,
  IdMito,
  IdRayosX,
  IdRecurso,
  IdTermino,
  NumeroDeVolumen,
} from '../compartido/identificadores.ts';

/** Los dos proyectos que crecen con el lector a lo largo del libro. */
export type HiloConductor = 'particulas' | 'mini-lenguaje';

/** Algo que el capítulo se compromete a explicar a fondo. */
export interface Tema {
  /** Corto y único dentro del capítulo: el texto lo reclama con `<Desarrolla tema="…" />`. */
  readonly id: string;
  /** Qué sabrá el lector al terminarlo, sin ambigüedad. */
  readonly compromiso: string;
}

export interface PlanDeCapitulo {
  readonly id: IdCapitulo;
  readonly slug: string;
  readonly titulo: string;
  /** La crisis que hace necesario el capítulo, formulada como pregunta. */
  readonly pregunta: string;
  /** Lo que el lector sabrá hacer al terminar. */
  readonly promesa: string;
  readonly bloques: readonly Bloque[];
  /** Un tema nombrado aquí se desarrolla en el capítulo; no basta mencionarlo. */
  readonly temas: readonly [Tema, ...Tema[]];
  /** Hay que haberlos leído. Siempre apuntan hacia atrás. */
  readonly prerrequisitos: readonly IdCapitulo[];
  /** Enriquecen la lectura, en cualquier dirección. */
  readonly dialogaCon: readonly IdCapitulo[];
  readonly hitos: readonly IdHito[];
  readonly seccionesOrigen: readonly number[];
  readonly mitos: readonly IdMito[];
  readonly laboratorios: readonly IdLaboratorio[];
  readonly laminas: readonly IdLamina[];
  readonly instrumentos: readonly IdInstrumento[];
  readonly rayosx: readonly IdRayosX[];
  /** Términos que este capítulo construye y define. Cada término tiene un único capítulo responsable. */
  readonly terminos: readonly IdTermino[];
  /** Obras sin las que el capítulo no podría escribirse. Se citan en el texto. */
  readonly fuentes: readonly [IdRecurso, IdRecurso, ...IdRecurso[]];
  /** Obras con las que seguir. Entre fuentes y lecturas, toda la biblioteca tiene su capítulo. */
  readonly lecturas: readonly IdRecurso[];
  readonly hilos: readonly HiloConductor[];
}

export interface PlanDeVolumen {
  readonly numero: NumeroDeVolumen;
  /** Una palabra: la capa. */
  readonly nombre: string;
  readonly titulo: string;
  readonly resumen: string;
  readonly carpetas: readonly IdCarpeta[];
  readonly capitulos: readonly PlanDeCapitulo[];
}

/** Lo que puede omitirse al redactar el plan; su ausencia equivale a una lista vacía. */
type Opcionales =
  | 'dialogaCon'
  | 'hitos'
  | 'seccionesOrigen'
  | 'mitos'
  | 'laboratorios'
  | 'laminas'
  | 'instrumentos'
  | 'rayosx'
  | 'lecturas'
  | 'hilos';

export type BorradorDeCapitulo = Omit<PlanDeCapitulo, Opcionales> & Partial<Pick<PlanDeCapitulo, Opcionales>>;

export function planificar(borrador: BorradorDeCapitulo): PlanDeCapitulo {
  return {
    dialogaCon: [],
    hitos: [],
    seccionesOrigen: [],
    mitos: [],
    laboratorios: [],
    laminas: [],
    instrumentos: [],
    rayosx: [],
    lecturas: [],
    hilos: [],
    ...borrador,
  };
}
