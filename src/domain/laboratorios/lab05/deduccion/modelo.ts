/**
 * Los datos de la mesa: qué se puede configurar, cómo está en cada instante y qué puede hacer el lector.
 *
 * Dos actividades sobre la misma materia:
 *
 * - `encajar`: una línea en la que el compilador tiene que deducir algo. El patrón de cada parámetro se apoya
 *   sobre el tipo de su argumento y baja capa a capa, hasta que en los huecos queda la respuesta. Después se
 *   juntan las respuestas, se mira lo que la plantilla exige y se escribe la función que sale.
 * - `colapsar`: la tabla de las referencias a referencias, que se destapa casilla a casilla.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

interface UnaLinea {
  /** Lo que hay declarado antes: la plantilla y las variables. */
  readonly cabecera: string;
  /** `f(x);`, `auto y = x;` o `Caja c(3);`. */
  readonly linea: string;
}
interface UnaTabla {
  /** El tipo que hay debajo de todas las referencias: `int`. */
  readonly tipo: string;
}

export type Configuracion =
  ({ readonly actividad: 'encajar' } & UnaLinea) | ({ readonly actividad: 'colapsar' } & UnaTabla);

export interface Encajando extends UnaLinea {
  readonly actividad: 'encajar';
  /** Lo que ya ha pasado, en el orden en que se hizo. */
  readonly hechos: readonly string[];
}

export interface Colapsando extends UnaTabla {
  readonly actividad: 'colapsar';
  /** Las casillas ya destapadas, por su número. */
  readonly destapadas: readonly number[];
}

export type Estado = Encajando | Colapsando;

export type Accion =
  | { readonly tipo: 'seguir' }
  /** Todo lo que falta, de un golpe. */
  | { readonly tipo: 'terminar' }
  /** Lo siguiente que le pasa a esa pieza: su pareja baja una capa, o su casilla se destapa. */
  | { readonly tipo: 'elegir'; readonly pieza: IdPieza };

export interface Suceso {
  readonly clase: 'hecho' | 'rechazo';
  readonly texto: string;
  /** Piezas que han cambiado. */
  readonly piezas: readonly IdPieza[];
}

/** Una de las dos máquinas. Recibe siempre su propio estado. */
export interface Maquina<E extends Estado> {
  /** El estado siguiente y lo que se cuenta de él, o por qué no procede. */
  readonly aplicar: (estado: E, accion: Accion) => Aplicada<E>;
  /** `null` cuando ya no queda nada por ocurrir. */
  readonly siguiente: (estado: E) => Accion | null;
  readonly describir: (accion: Accion, estado: E) => string;
  readonly piezas: (estado: E) => readonly IdPieza[];
  readonly examinar: (estado: E, id: IdPieza) => PiezaViva | null;
}

export type Aplicada<E extends Estado> =
  | {
      readonly procede: true;
      readonly estado: E;
      readonly texto: string;
      readonly tocadas: readonly IdPieza[];
    }
  | { readonly procede: false; readonly texto: string };

export const noProcede = (texto: string) => ({ procede: false, texto }) as const;
