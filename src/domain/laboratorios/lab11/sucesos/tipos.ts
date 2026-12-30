/**
 * Un servidor con cien conexiones abiertas. Casi todas están calladas, y de vez en cuando alguna pide algo.
 * La mesa compara quién se queda esperando a quién según cómo se entere el programa de que ha llegado algo.
 *
 * El tiempo va en microsegundos enteros.
 */
import type { Hecha, Nucleo } from './nucleo.ts';

/**
 * Cómo se reparte el trabajo:
 * - `hilo-por-cliente`: cada hilo se ocupa de una conexión y duerme mientras su cliente no dice nada.
 * - `reactor`: un hilo pregunta por todas a la vez, y el sistema le dice en cuáles hay algo que leer.
 * - `proactor`: un hilo deja pedidas todas las lecturas, y el sistema le dice cuáles están ya hechas.
 */
export type Modo = 'hilo-por-cliente' | 'reactor' | 'proactor';

export interface Trozo {
  readonly en: number;
  readonly bytes: number;
}

/** Lo que manda un cliente y lo que cuesta contestarle. */
export interface Peticion {
  readonly conexion: number;
  /** Cuándo llega cada parte, en orden. */
  readonly trozos: readonly [Trozo, ...Trozo[]];
  /** Lo que tarda el disco en traer lo que pide, o cero si no hace falta. */
  readonly disco: number;
  /** Lo que hay que calcular para contestarle, o cero si no hace falta. */
  readonly calculo: number;
}

export interface ConfiguracionDeSucesos {
  readonly modo: Modo;
  readonly conexiones: number;
  /** Hilos que atienden conexiones. Con `reactor` y `proactor`, uno solo. */
  readonly hilos: number;
  /** Hilos aparte para lo que tarda; cero si no hay. */
  readonly grupo: number;
  /** Hilos que pueden trabajar a la vez. */
  readonly nucleos: number;
  /** Con `reactor`, si el aviso se repite mientras queden datos o llega una sola vez. */
  readonly aviso: 'nivel' | 'flanco';
  /** Con `reactor`, si a la petición le falta algo, vuelve a leer hasta que no quede nada en el sistema. */
  readonly apurar: boolean;
  /** Avisos que se recogen de una vez como mucho. */
  readonly avisosPorVez: number;
  /** Bytes que caben en cada lectura. */
  readonly bufer: number;
  readonly peticiones: readonly Peticion[];
}

export interface Conexion {
  readonly cerrada: boolean;
  /** Bytes que tendrá la petición entera; cero mientras el cliente no haya empezado a hablar. */
  readonly pide: number;
  readonly enviados: number;
  /** Bytes que ya tiene el programa. */
  readonly recibidos: number;
  readonly disco: number;
  readonly calculo: number;
  /** Cuándo llegó el último byte de la petición; `null` si aún falta algo. */
  readonly completa: number | null;
  /** Cuándo salió la respuesta. */
  readonly contestada: number | null;
}

/** Qué espera un hilo dormido. */
export type Espera = 'cliente' | 'avisos' | 'encargos' | 'disco';

export type Tarea =
  /** Volver a ponerse en marcha después de dormir. */
  | { readonly tipo: 'despertar'; readonly espera: Espera; readonly dormido: number }
  /**
   * Preguntar al sistema si hay novedades. Es `retomada` si el hilo se durmió dentro de la llamada: al
   * despertar la termina, no hace otra. `cuantas` son las lecturas hechas que se llevará.
   */
  | {
      readonly tipo: 'recoger';
      readonly retomada: boolean;
      readonly cuantas: number;
      readonly sinLlamar: boolean;
    }
  | { readonly tipo: 'leer'; readonly conexion: number; readonly retomada: boolean }
  | { readonly tipo: 'disco'; readonly conexion: number }
  | { readonly tipo: 'calcular'; readonly conexion: number }
  | { readonly tipo: 'escribir'; readonly conexion: number }
  /** Pasarle la petición al grupo de trabajo. */
  | { readonly tipo: 'encargar'; readonly conexion: number };

export type Fase =
  /** No gasta procesador. Si espera al disco, ya se sabe cuándo vuelve. */
  | {
      readonly tipo: 'dormido';
      readonly espera: Espera;
      readonly desde: number;
      readonly vuelve: number | null;
    }
  /** Tiene qué hacer y no hay núcleo libre. */
  | { readonly tipo: 'en-turno'; readonly desde: number }
  /** Hace la primera de sus tareas. */
  | { readonly tipo: 'ocupado'; readonly desde: number; readonly acaba: number }
  /** Ya no le queda ninguna conexión que atender. */
  | { readonly tipo: 'acabado' };

export type Papel = 'cliente' | 'avisos' | 'grupo';

export interface Hilo {
  readonly papel: Papel;
  /** La conexión que atiende, si es de una sola. */
  readonly conexion: number | null;
  readonly fase: Fase;
  /** Lo que tiene por hacer, en orden. */
  readonly tareas: readonly Tarea[];
}

export interface Llegada {
  readonly en: number;
  readonly conexion: number;
  readonly bytes: number;
}

export interface EstadoDeSucesos {
  readonly configuracion: ConfiguracionDeSucesos;
  readonly ahora: number;
  readonly nucleo: Nucleo;
  readonly conexiones: readonly Conexion[];
  readonly hilos: readonly Hilo[];
  /** Hilos que esperan un núcleo libre, en orden. */
  readonly turno: readonly number[];
  /** Conexiones que aún no atiende nadie porque no hay hilo para ellas. */
  readonly puerta: readonly number[];
  /** Peticiones para el grupo de trabajo que nadie ha cogido. */
  readonly encargos: readonly number[];
  /** Con `proactor`, lo que el programa ha pedido y el sistema todavía no ha visto. */
  readonly pedidas: readonly Omit<Hecha, 'bytes'>[];
  /** Con `proactor`, las lecturas de disco que están en marcha. */
  readonly discos: readonly { readonly conexion: number; readonly acaba: number }[];
  /** Lo que mandarán los clientes, por orden de hora. */
  readonly llegadas: readonly Llegada[];
  /** Veces que el programa ha llamado al sistema para saber, leer o escribir. */
  readonly llamadas: number;
  /** Veces que se ha despertado un hilo. */
  readonly despertares: number;
  /** Lo más que ha habido despierto a la vez. */
  readonly despiertosALaVez: number;
}

/** Lo que puede pedir el lector en nombre de una conexión callada. */
export const CLASES_DE_PETICION = ['corta', 'con-disco', 'con-calculo', 'a-medias'] as const;
export type ClaseDePeticion = (typeof CLASES_DE_PETICION)[number];

export type AccionDeSucesos =
  | { readonly tipo: 'sigue' }
  /** El cliente de esa conexión habla ahora. Si había dejado algo a medias, manda lo que faltaba. */
  | { readonly tipo: 'habla'; readonly conexion: number; readonly clase: ClaseDePeticion }
  | { readonly tipo: 'cuelga'; readonly conexion: number };

interface DeHilo {
  readonly hilo: number;
  readonly papel: Papel;
}
interface DeConexion {
  readonly conexion: number;
}

export type SucesoDeSucesos =
  | (DeConexion & {
      readonly tipo: 'llega';
      readonly bytes: number;
      readonly faltan: number;
      /**
       * Qué pasa con lo que llega: se apunta un aviso, ya había uno apuntado, se copia en el búfer que estaba
       * esperando, no hay ninguno esperando, despierta a su hilo, su hilo está con otra cosa o nadie atiende
       * todavía a esa conexión.
       */
      readonly encuentra:
        'aviso' | 'ya-avisado' | 'bufer' | 'sin-bufer' | 'su-hilo' | 'su-hilo-ocupado' | 'nadie';
    })
  | (DeConexion & { readonly tipo: 'cuelga' })
  | (DeHilo & { readonly tipo: 'despierta'; readonly espera: Espera; readonly dormido: number })
  | (DeHilo & { readonly tipo: 'sin-nucleo'; readonly delante: number })
  | (DeHilo & {
      readonly tipo: 'recoge-avisos';
      readonly avisos: readonly number[];
      /** Con aviso por nivel, todos vuelven a la lista. */
      readonly vuelven: boolean;
      readonly quedan: number;
    })
  | (DeHilo & {
      readonly tipo: 'recoge-hechas';
      readonly hechas: readonly Hecha[];
      /** Ya estaban en la cola compartida, y no ha hecho falta llamar al sistema para verlas. */
      readonly sinLlamar: boolean;
      /** En el mismo paso se ha llenado de lo mismo, y la cola se ve como estaba. */
      readonly colaIgual: boolean;
    })
  /** El programa pide una lectura de algo que ya había llegado, y el sistema no tiene que esperar para hacerla. */
  | (DeConexion & {
      readonly tipo: 'lee-en-el-acto';
      /** Cero, si el cliente ha colgado. */
      readonly bytes: number;
      /** Bytes que se quedan en el sistema porque no cabían. */
      readonly quedan: number;
      readonly colaIgual: boolean;
    })
  | (DeHilo &
      DeConexion & {
        readonly tipo: 'lee';
        readonly bytes: number;
        readonly faltan: number;
        /** Bytes que se quedan en el sistema porque no cabían. */
        readonly quedan: number;
      })
  | (DeHilo & DeConexion & { readonly tipo: 'nada-que-leer' })
  /** Con `proactor`: la lectura estaba hecha cuando llegó el aviso. */
  | (DeHilo & DeConexion & { readonly tipo: 'ya-estaba'; readonly bytes: number; readonly faltan: number })
  | (DeHilo & DeConexion & { readonly tipo: 'va-al-disco'; readonly tarda: number })
  | (DeConexion & { readonly tipo: 'pide-al-disco'; readonly tarda: number })
  /** Si un hilo dormía hasta que acabara el disco, es ese; si no, el resultado va a la cola de lo hecho. */
  | (DeConexion & { readonly tipo: 'trae-el-disco'; readonly hilo: number | null })
  | (DeHilo & DeConexion & { readonly tipo: 'empieza-a-calcular'; readonly tarda: number })
  | (DeHilo & DeConexion & { readonly tipo: 'calculado'; readonly tarda: number })
  | (DeHilo & DeConexion & { readonly tipo: 'encarga'; readonly delante: number })
  | (DeHilo & DeConexion & { readonly tipo: 'coge' })
  | (DeHilo &
      DeConexion & {
        readonly tipo: 'contesta';
        readonly tardo: number;
        /** La mandó el sistema, porque estaba pedida, y el hilo se entera ahora. */
        readonly yaEnviada: boolean;
      })
  | (DeHilo & DeConexion & { readonly tipo: 'se-despide' })
  | (DeHilo & {
      readonly tipo: 'se-duerme';
      readonly espera: Espera;
      /** La conexión a la que espera, si espera a una sola. */
      readonly conexion: number | null;
    })
  | (DeHilo & { readonly tipo: 'acaba' })
  | { readonly tipo: 'no-procede'; readonly porque: string };
