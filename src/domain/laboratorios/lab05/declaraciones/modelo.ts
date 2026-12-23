/**
 * Los datos de la mesa: qué se puede configurar, cómo está en cada instante y qué puede hacer el lector.
 *
 * La mesa tiene cinco actividades sobre la misma materia. Cada una es una pequeña máquina con su estado,
 * y todas se apoyan en el mismo analizador:
 *
 * - `analizar`: el analizador lee la declaración símbolo a símbolo y va escribiendo la frase.
 * - `leer`: el lector va del nombre hacia fuera eligiendo la capa siguiente, con las recetas al lado.
 * - `escribir`: al revés, de la frase a la declaración.
 * - `quitar`: se quita una pieza y se mira si el tipo cambia.
 * - `asignar`: se intenta escribir en cada objeto al que se llega desde el nombre.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { IdNodo } from '../comun/arbol.ts';
import type { CapaElegida } from '../comun/escritura.ts';
import type { Lenguaje } from '../comun/lexico.ts';

/** Una cadena de capas del nombre hacia fuera, con el tipo en el que acaba. */
export interface Pedido {
  readonly capas: readonly CapaElegida[];
  readonly base: string;
}

interface SobreUnTexto {
  readonly texto: string;
  readonly lenguaje: Lenguaje;
}

export type Configuracion =
  | ({ readonly actividad: 'analizar' } & SobreUnTexto)
  | ({ readonly actividad: 'leer'; readonly recetas: boolean } & SobreUnTexto)
  | { readonly actividad: 'escribir'; readonly nombre: string; readonly pedido: Pedido | null }
  | ({ readonly actividad: 'quitar' } & SobreUnTexto)
  | ({ readonly actividad: 'asignar' } & SobreUnTexto);

export interface Analizando extends SobreUnTexto {
  readonly actividad: 'analizar';
  /** Pasos que ha dado el analizador. */
  readonly pasos: number;
}

export interface Leyendo extends SobreUnTexto {
  readonly actividad: 'leer';
  readonly recetas: boolean;
  /** Capas leídas, en orden; la última puede ser `BASE`. */
  readonly leidas: readonly IdNodo[];
}

export interface Escribiendo {
  readonly actividad: 'escribir';
  readonly nombre: string;
  readonly pedido: Pedido | null;
  readonly capas: readonly CapaElegida[];
  readonly base: string | null;
}

export interface Quitando extends SobreUnTexto {
  readonly actividad: 'quitar';
  /** Piezas que ya se han quitado para probar, por su nombre. */
  readonly probadas: readonly IdPieza[];
}

export interface Asignando extends SobreUnTexto {
  readonly actividad: 'asignar';
  /** Objetos en los que ya se ha intentado escribir, por su número. */
  readonly probados: readonly number[];
}

export type Estado = Analizando | Leyendo | Escribiendo | Quitando | Asignando;

export type Accion =
  /** Lo que haga la máquina a continuación. */
  | { readonly tipo: 'seguir' }
  /** Todo lo que falta, de un golpe. */
  | { readonly tipo: 'terminar' }
  | { readonly tipo: 'elegir'; readonly pieza: IdPieza }
  | { readonly tipo: 'anadir'; readonly capa: CapaElegida }
  | { readonly tipo: 'poner-base'; readonly base: string };

export interface Suceso {
  readonly clase: 'hecho' | 'rechazo';
  readonly texto: string;
  /** Piezas que han cambiado. */
  readonly piezas: readonly IdPieza[];
}

/** El final de la cadena: el tipo base, que se lee el último. */
export const BASE = 'base';

/** Una de las cinco máquinas. Recibe siempre su propio estado. */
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

/** Lo que se ofrece en el menú de capas al escribir y lo que se acepta como tipo base. */
export const BASES = [
  'int',
  'char',
  'double',
  'bool',
  'unsigned int',
  'long',
  'const int',
  'const char',
  'void',
] as const;

/** Un apartado de la norma como se cita en un texto: «`[dcl.fct]` ¶5». Sin el código, `[` abriría un término. */
export const citar = (regla: string): string =>
  regla.replace(/\[[a-z.]+\]/gu, (apartado) => `\`${apartado}\``);

export const codigo = (texto: string): string =>
  `\`${texto.replace(/`/gu, "'").replace(/\s+/gu, ' ').trim()}\``;
