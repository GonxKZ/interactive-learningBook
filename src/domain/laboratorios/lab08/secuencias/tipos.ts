/** Los tipos de la mesa, juntos para que el relato, las piezas y las escenas hablen de lo mismo. */
import type { Escenario, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Accion, Marcha, Suceso } from '../comun/marcha.ts';
import type { Paso, Resultado } from './hechos.ts';
import type { EstadoDeSecuencia, Forma, Operacion } from './modelo.ts';

export interface Configuracion extends Forma {
  /** Las operaciones que hará la escena, en orden. */
  readonly programa: readonly Operacion[];
  readonly geometria: Geometria;
}

export type Estado = Marcha<EstadoDeSecuencia, Operacion, Paso, Resultado>;
export type AccionDeSecuencias = Accion<Operacion>;
export type SucesoDeSecuencias = Suceso<Operacion, Paso, Resultado>;
export type Escena = Escenario<Configuracion, Estado, AccionDeSecuencias>;
export type MesaDeSecuencias = Mesa<Configuracion, Estado, AccionDeSecuencias, SucesoDeSecuencias>;
