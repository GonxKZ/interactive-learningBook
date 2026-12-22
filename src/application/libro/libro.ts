/**
 * Lo que el libro sabe, visto por quien construye sus páginas.
 *
 * Son tres almacenes independientes: la biblioteca (las obras y su historia), el contenido (lo que hemos
 * escrito) y la evidencia (lo que ocurrió al ejecutar los programas). Cada uno se abre una vez por
 * construcción y se comprueba al abrirlo: quien lo recibe puede dar por hecho que sus referencias existen.
 */
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type {
  IdCapitulo,
  IdDiseccion,
  IdEcuacion,
  IdEjemplo,
  IdLaboratorio,
  IdLamina,
  IdMito,
  IdMotor,
  IdRayosX,
  IdRecurso,
  IdSecuencia,
  IdTermino,
} from '#dominio/compartido/identificadores.ts';
import type { Elemento, IndiceDeConexiones } from '#dominio/conexiones/conexiones.ts';
import type { Seccion } from '#dominio/conexiones/sentidos.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type {
  Ejecucion,
  ManifiestoDeEjemplo,
  Medicion,
  RayosX,
  ResultadoDeEjemplo,
} from '#dominio/evidencia/evidencia.ts';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import type { FichaDeMesa, Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mito } from '#dominio/mitos/mito.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';

export interface Biblioteca {
  /** «completa» si se han comprobado los documentos uno a uno; «instantanea» si aquí solo hay sus datos. */
  readonly modo: 'completa' | 'instantanea';
  readonly recursos: ReadonlyMap<IdRecurso, Recurso>;
  readonly hipergrafo: Hipergrafo;
}

export interface Contenido {
  readonly plan: readonly PlanDeVolumen[];
  /** Apartados de cada capítulo escrito, en el orden en que se leen. Los que faltan por escribir no están. */
  readonly secciones: ReadonlyMap<IdCapitulo, readonly Seccion[]>;
  readonly terminos: ReadonlyMap<IdTermino, Termino>;
  readonly mitos: ReadonlyMap<IdMito, Mito>;
  readonly laminas: ReadonlyMap<IdLamina, Lamina>;
  readonly disecciones: ReadonlyMap<IdDiseccion, Diseccion>;
  readonly ecuaciones: ReadonlyMap<IdEcuacion, Ecuacion>;
  readonly secuencias: ReadonlyMap<IdSecuencia, Secuencia>;
  /** Portada de cada laboratorio: título, resumen y orden de sus mesas. */
  readonly laboratorios: ReadonlyMap<IdLaboratorio, Laboratorio>;
  /** Ficha de cada mesa de un laboratorio y de cada instrumento. */
  readonly mesas: ReadonlyMap<IdMotor, FichaDeMesa>;
  /** Título de lo que va dentro de un capítulo: programas, mediciones, rayos X, predicciones, ejercicios. */
  readonly incrustados: ReadonlyMap<Elemento, string>;
  readonly conexiones: IndiceDeConexiones;
}

/** Todo lo que hace falta para nombrar y enlazar cualquier elemento. */
export interface Libro {
  readonly biblioteca: Biblioteca;
  readonly contenido: Contenido;
}

export interface EjemploComprobado {
  readonly manifiesto: ManifiestoDeEjemplo;
  readonly resultado: ResultadoDeEjemplo;
  /** Texto de cada archivo, por su nombre. */
  readonly fuentes: ReadonlyMap<string, string>;
}

/**
 * Resultados guardados. Pedir uno que no existe, o cuya huella no coincide con las fuentes, es un error:
 * ninguna página se construye con un resultado viejo.
 */
export interface Evidencia {
  readonly ejemplo: (id: IdEjemplo) => Promise<EjemploComprobado>;
  readonly ejecucion: (id: IdEjemplo) => Promise<Ejecucion>;
  readonly rayosX: (id: IdRayosX) => Promise<RayosX>;
  readonly medicion: (id: IdEjemplo) => Promise<Medicion>;
}
