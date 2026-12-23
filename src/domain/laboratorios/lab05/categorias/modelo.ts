/**
 * Los datos de la mesa: qué se puede configurar, cómo está en cada instante y qué puede hacer el lector.
 *
 * Dos actividades sobre la misma materia:
 *
 * - `clasificar`: una expresión y su árbol. De cada nodo se contestan dos preguntas, y las respuestas lo
 *   dejan en una de tres casillas. Al final se prueba a ligarle cada clase de referencia.
 * - `ejecutar`: unas líneas de C++ con una clase que cuenta lo que le pasa. Se ve nacer, copiarse, vaciarse
 *   y morir a cada objeto, también a los que no tienen nombre.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { IdNodo } from '../comun/arbol.ts';
import type { Modo } from '../comun/programa.ts';

interface UnaExpresion {
  /** Las declaraciones que hay antes: `int f(int&);`. */
  readonly cabecera: string;
  readonly expresion: string;
}
interface UnPrograma {
  readonly lineas: string;
  readonly modo: Modo;
}

export type Configuracion =
  ({ readonly actividad: 'clasificar' } & UnaExpresion) | ({ readonly actividad: 'ejecutar' } & UnPrograma);

export interface Clasificando extends UnaExpresion {
  readonly actividad: 'clasificar';
  /** Los nodos ya clasificados, en el orden en que se hizo. */
  readonly juzgados: readonly IdNodo[];
  /** Las referencias que ya se han intentado ligar a la expresión entera, por su número. */
  readonly probadas: readonly number[];
}

export interface Ejecutando extends UnPrograma {
  readonly actividad: 'ejecutar';
  /** Cosas que ya han pasado. */
  readonly hechos: number;
}

export type Estado = Clasificando | Ejecutando;

export type Accion =
  | { readonly tipo: 'seguir' }
  /** Todo lo que falta, de un golpe. */
  | { readonly tipo: 'terminar' }
  /** Clasificar ese nodo, o probar esa referencia. */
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
