/** Los tipos de la mesa, juntos para que el relato, las piezas y las escenas hablen de lo mismo. */
import type { Escenario, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Accion, Marcha, Suceso } from '../comun/marcha.ts';
import type { EstadoDelConjunto, Forma, Operacion } from './modelo.ts';
import type { Paso, Resultado } from './planes.ts';

export interface Configuracion extends Forma {
  /** Lo que ya tiene dentro el conjunto cuando empieza la escena. */
  readonly inicial: readonly Operacion[];
  /** Las operaciones que hará la escena, en orden. */
  readonly programa: readonly Operacion[];
  readonly geometria: Geometria;
}

export type Estado = Marcha<EstadoDelConjunto, Operacion, Paso, Resultado>;
export type AccionDelConjunto = Accion<Operacion>;
export type SucesoDelConjunto = Suceso<Operacion, Paso, Resultado>;
export type Escena = Escenario<Configuracion, Estado, AccionDelConjunto>;
export type MesaDelConjunto = Mesa<Configuracion, Estado, AccionDelConjunto, SucesoDelConjunto>;
