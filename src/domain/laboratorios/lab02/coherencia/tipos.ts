/** Qué hay en la mesa `lab02/coherencia` y qué puede pasar en ella. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Devolucion, EstadoDeCopia, Peticion, Protocolo } from './tabla.ts';

export const BYTES_POR_LINEA = 64;
export const BYTES_POR_DATO = 8;
export const NUCLEOS_COMO_MUCHO = 4;
export const LINEAS_COMO_MUCHO = 4;

export interface Variable {
  readonly nombre: string;
  /** Dónde empieza, contando desde el principio de la línea 0. Ocupa 8 bytes. */
  readonly byte: number;
}

/** `variable` es el lugar que ocupa en la lista de la configuración. */
export type Operacion =
  | { readonly tipo: 'leer'; readonly variable: number }
  | { readonly tipo: 'escribir'; readonly variable: number; readonly valor: number }
  /** Sumar uno sin que nadie se meta en medio, como hace `lock add`. */
  | { readonly tipo: 'sumar'; readonly variable: number }
  /** Hace falta el sitio que ocupa la línea de esa variable. */
  | { readonly tipo: 'echar'; readonly variable: number };

export interface Configuracion {
  readonly protocolo: Protocolo;
  readonly variables: readonly Variable[];
  /** Lo que ejecuta cada núcleo, de arriba abajo. */
  readonly programas: readonly (readonly Operacion[])[];
  /** Qué núcleo da cada paso si el lector no elige otro. Cada uno sale tantas veces como operaciones tiene. */
  readonly turnos: readonly number[];
  /** Si se cuenta cada mensaje o cada operación entera. */
  readonly ritmo: 'mensaje' | 'operacion';
}

export interface Dato {
  readonly valor: number;
  /** Cuántas veces se ha escrito esa variable cuando valía esto. Distingue una copia vieja aunque valga lo mismo. */
  readonly version: number;
}

export interface Copia {
  readonly estado: EstadoDeCopia;
  /** Los datos de la línea, por orden. Una copia inválida conserva los que tenía; `null` si no hay copia. */
  readonly datos: readonly Dato[] | null;
}

/**
 * Lo que sabe la memoria de una línea: que no la tiene nadie, que la ha repartido para leer o que hay una
 * caché que responde de ella. En el libro, I, S y E, M u O (tablas 7.12, 7.15 y 8.4).
 */
export type Apunte = 'nadie' | 'repartida' | 'con-dueno';

export interface LineaDeMemoria {
  readonly apunte: Apunte;
  /** Solo los lleva el directorio: quién responde de ella y quiénes la tienen para leer. */
  readonly dueno: number | null;
  readonly lectores: readonly number[];
  readonly datos: readonly Dato[];
}

export type Lugar = number | 'memoria';

export type ClaseDeMensaje =
  Peticion | Devolucion | 'Fwd-GetS' | 'Fwd-GetM' | 'Inv' | 'Inv-Ack' | 'Datos' | 'Put-Ack';

export interface Mensaje {
  readonly numero: number;
  readonly clase: ClaseDeMensaje;
  readonly de: Lugar;
  readonly para: readonly Lugar[];
  readonly linea: number;
  readonly datos: readonly Dato[] | null;
  /** Con los datos: cuántos acuses tiene que esperar quien los recibe. */
  readonly acuses: number;
  /** Con los datos: si nadie más tiene la línea. */
  readonly exclusiva: boolean;
}

/** Por qué hace falta mandar un mensaje. */
export type Motivo =
  /** El núcleo no tiene copia ni caducada. */
  | 'sin-copia'
  /** La tiene para leer y quiere escribir. */
  | 'permiso'
  /** Se la quitaron, y la variable que busca ha cambiado desde entonces. */
  | 'verdadera'
  /** Se la quitaron, y la variable que busca sigue como estaba. */
  | 'falsa'
  /** Hace falta el sitio. */
  | 'sitio';

/** La petición que está en marcha. Hasta que acaba no empieza otra. */
export interface Transaccion {
  readonly nucleo: number;
  readonly operacion: Operacion;
  readonly linea: number;
  readonly motivo: Motivo;
  /** Lo que ha llegado ya. */
  readonly datos: readonly Dato[] | null;
  readonly exclusiva: boolean;
  readonly contestada: boolean;
  /** Los acuses que faltan. */
  readonly acuses: number;
}

export interface Cuentas {
  readonly peticiones: number;
  readonly mensajes: number;
  /** Veces que una caché ha tenido que buscar una línea por encargo de otro núcleo. */
  readonly busquedas: number;
  readonly entreCaches: number;
  readonly deLaMemoria: number;
  readonly aLaMemoria: number;
  readonly invalidadas: number;
  /** Escrituras que han pasado de E a M sin decir nada. */
  readonly calladas: number;
  readonly verdaderas: number;
  readonly falsas: number;
}

/** Las cachés, la memoria y lo que va de una a otra. */
export interface Sistema {
  /** Por núcleo y por línea. */
  readonly copias: readonly (readonly Copia[])[];
  readonly memoria: readonly LineaDeMemoria[];
  /** Lo último que se ha escrito en cada variable, esté donde esté. */
  readonly vigente: readonly Dato[];
  readonly mensajes: readonly Mensaje[];
  readonly enCurso: Transaccion | null;
  readonly cuentas: Cuentas;
}

export interface Lectura {
  readonly nucleo: number;
  readonly variable: number;
  readonly dato: Dato;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly sistema: Sistema;
  /** Cuántas operaciones de su programa ha empezado cada núcleo. */
  readonly empezadas: readonly number[];
  /** Los turnos que quedan. */
  readonly turnos: readonly number[];
  /** Lo último que ha leído cada núcleo. */
  readonly leido: readonly (Lectura | null)[];
  /** Las casillas de la tabla que se han usado en el último paso, con sus identificadores. */
  readonly casillas: readonly IdPieza[];
}

export type Accion =
  /** Llegan los mensajes que están de camino. */
  | { readonly tipo: 'entregar' }
  /** Un núcleo hace la operación siguiente de su programa. */
  | { readonly tipo: 'empezar'; readonly nucleo: number }
  /** El lector pide a un núcleo que haga otra cosa. */
  | { readonly tipo: 'pedir'; readonly nucleo: number; readonly operacion: Operacion };

export interface Suceso {
  readonly tipo: 'operacion' | 'entrega' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}
