/** Con qué empieza la mesa y qué recuerda. */
import type { Configuracion, Ejecucion } from './bucle.ts';

export interface Puesta extends Configuracion {
  /** Si se cuenta con baldosas. Al principio del capítulo aún no se ha hablado de bucles ni de variables. */
  readonly enElSuelo: boolean;
}

export interface Estado extends Ejecucion {
  readonly enElSuelo: boolean;
}
