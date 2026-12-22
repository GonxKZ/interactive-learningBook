/** Los tipos de la mesa, juntos para que el relato, las piezas y las escenas hablen de lo mismo. */
import type { Escenario, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Accion, Marcha, Suceso } from '../comun/marcha.ts';
import type { Paso, Resultado } from './hechos.ts';
import type { EstadoDelArbol, Forma, Operacion } from './modelo.ts';

export interface Configuracion extends Forma {
  /** Las claves que ya hay cuando empieza la escena, en el orden en que entraron. */
  readonly inicial: readonly number[];
  /** Las operaciones que hará la escena, en orden. */
  readonly programa: readonly Operacion[];
  readonly geometria: Geometria;
}

export type Estado = Marcha<EstadoDelArbol, Operacion, Paso, Resultado>;
export type AccionDelArbol = Accion<Operacion>;
export type SucesoDelArbol = Suceso<Operacion, Paso, Resultado>;
export type Escena = Escenario<Configuracion, Estado, AccionDelArbol>;
export type MesaDeArboles = Mesa<Configuracion, Estado, AccionDelArbol, SucesoDelArbol>;
