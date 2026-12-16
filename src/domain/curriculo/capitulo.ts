/**
 * El plan curricular: qué capítulos existen, qué se comprometen a explicar y en qué orden se leen.
 */
import type {
  Bloque,
  IdCapitulo,
  IdCarpeta,
  IdHiperarista,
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
  readonly titulo: string;
  /** Lo que alguien se preguntaría delante de su programa y el capítulo contesta. */
  readonly pregunta: string;
  /** Lo que el lector sabrá hacer al terminar. */
  readonly promesa: string;
  readonly bloques: readonly Bloque[];
  /** Un tema nombrado aquí se desarrolla en el capítulo; no basta mencionarlo. */
  readonly temas: readonly [Tema, ...Tema[]];
  /**
   * Los capítulos que le recomendarías leer antes a quien llega directo a este. Siempre anteriores.
   * Las dependencias exactas, término a término, se calculan a partir del texto.
   */
  readonly prerrequisitos: readonly IdCapitulo[];
  /** Enriquecen la lectura, en cualquier dirección. */
  readonly dialogaCon: readonly IdCapitulo[];
  /** Hitos cuya historia cuenta este capítulo. Cada hito se cuenta en uno solo. */
  readonly hitos: readonly IdHito[];
  /** Temas que atraviesan el libro y que este capítulo continúa. */
  readonly hiperaristas: readonly IdHiperarista[];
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
  /** En orden de lectura. El número de cada capítulo es su lugar en esta lista. */
  readonly capitulos: readonly PlanDeCapitulo[];
}

/** Lo que puede omitirse al redactar el plan; su ausencia equivale a una lista vacía. */
type Opcionales =
  | 'dialogaCon'
  | 'hitos'
  | 'hiperaristas'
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
    hiperaristas: [],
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

/** Todos los capítulos, en el orden en que se leen. */
export function capitulosDe(plan: readonly PlanDeVolumen[]): readonly PlanDeCapitulo[] {
  return plan.flatMap((volumen) => volumen.capitulos);
}

/** El lugar de un capítulo, tal como lo ve el lector. Cambia si se reordena el libro; su nombre, no. */
export interface Numeracion {
  readonly volumen: NumeroDeVolumen;
  readonly numero: number;
  /** «2·15». */
  readonly etiqueta: string;
}

export function numerar(plan: readonly PlanDeVolumen[]): ReadonlyMap<IdCapitulo, Numeracion> {
  return new Map(
    plan.flatMap(({ numero: volumen, capitulos }) =>
      capitulos.map(({ id }, indice) => {
        const numero = indice + 1;
        return [id, { volumen, numero, etiqueta: `${volumen}·${numero}` }] as const;
      }),
    ),
  );
}
