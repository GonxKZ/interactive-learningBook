/**
 * Muchos clientes a la vez. Una tienda atiende compras, que necesitan al servicio de pagos, y consultas, que
 * necesitan al catálogo. Aquí no importa qué mensaje llega antes, sino cuántos llegan y cuánto esperan.
 *
 * El tiempo va en microsegundos enteros: así las sumas de esperas son exactas y se pueden comparar con el
 * área que queda debajo de la curva de los que esperan (ley de Little).
 */

export const CLASES = ['compra', 'consulta'] as const;
export type Clase = (typeof CLASES)[number];

export const DESTINOS = ['pagos', 'catalogo'] as const;
export type Destino = (typeof DESTINOS)[number];

/** A qué servicio llama la tienda para cada clase de petición. */
export const DESTINO_DE: Readonly<Record<Clase, Destino>> = { compra: 'pagos', consulta: 'catalogo' };

export type Reparto = 'fijo' | 'exponencial';

export interface Llegadas {
  /** Milisegundos entre una y la siguiente: exactos si el reparto es fijo; de media, si es exponencial. */
  readonly cadaMs: number;
  readonly reparto: Reparto;
  readonly cuantas: number;
}

export interface ConfiguracionDeDestino {
  /** Peticiones que atiende a la vez. */
  readonly puestos: number;
  readonly mediaMs: number;
  readonly reparto: Reparto;
  /** Cuántas pueden esperar; `null` si la cola no tiene límite. */
  readonly cola: number | null;
  /** Antes de ponerse con una, mira si alguien sigue esperándola. */
  readonly miraElPlazo: boolean;
}

export interface Reintentos {
  /** Veces que se vuelve a llamar después de la primera. */
  readonly maximo: number;
  readonly esperaMs: number;
  /** Cada espera es el doble de la anterior, hasta `topeMs`. */
  readonly crece: boolean;
  readonly topeMs: number;
  /** Se espera un tiempo al azar entre cero y el que toque. */
  readonly alAzar: boolean;
}

/** El cortacircuitos: tras `umbral` fallos seguidos deja de llamar, y pasado `descansoMs` prueba con una. */
export interface Plomos {
  readonly umbral: number;
  readonly descansoMs: number;
}

export type Salud = 'bien' | 'lento' | 'apagado';

/** Algo que se estropea solo a una hora fija. */
export interface Averia {
  readonly destino: Destino;
  readonly enMs: number;
  readonly salud: Salud;
}

export interface ConfiguracionDeCarga {
  readonly modo: 'carga';
  readonly semilla: number;
  readonly llegadas: Partial<Readonly<Record<Clase, Llegadas>>>;
  readonly destinos: Readonly<Record<Destino, ConfiguracionDeDestino>>;
  /** Hilos de la tienda, que esperan mientras alguien contesta. `null` si nunca faltan. */
  readonly hilos: number | null;
  /** Reparte los hilos entre las dos clases en vez de compartirlos. */
  readonly compartimentos: Readonly<Record<Clase, number>> | null;
  /** Lo que espera la tienda una respuesta; `null` si espera para siempre. */
  readonly plazoMs: number | null;
  readonly reintentos: Reintentos;
  readonly plomos: Plomos | null;
  readonly averias: readonly Averia[];
  /** Cuántas veces más tarda un servicio que va lento. */
  readonly lentitud: number;
  /** Anchura de cada tramo de la gráfica; `null` si no se dibuja. */
  readonly tramoMs: number | null;
}

/** Una petición de un cliente que todavía no tiene respuesta. */
export interface Peticion {
  readonly numero: number;
  readonly clase: Clase;
  readonly llego: number;
  readonly intento: number;
  readonly fase: 'sin-hilo' | 'espera-respuesta' | 'entre-intentos';
}

/** Lo que tiene un servicio por hacer. Sigue ahí aunque la tienda haya dejado de esperarlo. */
export interface Encargo {
  readonly numero: number;
  readonly intento: number;
  readonly clase: Clase;
  readonly llego: number;
  /** En qué puesto se está haciendo, contando desde 1; `null` si está en la cola. */
  readonly puesto: number | null;
  /** Cuándo se empezó a hacer; `null` si está en la cola. */
  readonly empezo: number | null;
}

export interface EstadoDeDestino {
  readonly salud: Salud;
  /** En orden de llegada, con los que se están haciendo delante. */
  readonly encargos: readonly Encargo[];
}

export type Cita = { readonly en: number; readonly orden: number } & (
  | { readonly tipo: 'llega'; readonly clase: Clase }
  | { readonly tipo: 'acaba'; readonly destino: Destino; readonly numero: number; readonly intento: number }
  | { readonly tipo: 'vence'; readonly numero: number; readonly intento: number }
  | { readonly tipo: 'reintenta'; readonly numero: number }
  | { readonly tipo: 'averia'; readonly destino: Destino; readonly salud: Salud }
);

export interface CuentasDeClase {
  readonly llegadas: number;
  readonly servidas: number;
  /** Las que se quedaron sin respuesta después de gastar los intentos. */
  readonly fallidas: number;
  /** Suma y máximo de lo que han tardado las servidas. */
  readonly esperaServidas: number;
  readonly esperaMayor: number;
}

export interface CuentasDeDestino {
  /** Encargos que ha terminado, los esperara alguien o no. En pagos, cada uno es un cobro. */
  readonly hechos: number;
  /** Llamadas que le han llegado, contando los reintentos. */
  readonly llamadas: number;
  readonly rechazadas: number;
  /** Microsegundos trabajados, y los que se gastaron en algo que ya no esperaba nadie. */
  readonly trabajo: number;
  readonly trabajoTirado: number;
  /** Encargos que dejó sin hacer porque ya no los esperaba nadie. */
  readonly saltados: number;
}

/** Lo que ocurrió en un tramo de tiempo, para dibujarlo. */
export interface Tramo {
  readonly llamadas: number;
  readonly servidas: number;
  readonly fallidas: number;
  /** Encargos en pagos, entre la cola y los puestos, al acabar el tramo. */
  readonly enPagos: number;
}

export interface EstadoDeCarga {
  readonly modo: 'carga';
  readonly configuracion: ConfiguracionDeCarga;
  /** Microsegundos desde el principio. */
  readonly ahora: number;
  /** Lo que está previsto, por orden de hora. */
  readonly agenda: readonly Cita[];
  /** Citas apuntadas hasta ahora: desempata las que caen a la vez. */
  readonly citas: number;
  /** Peticiones que han llegado hasta ahora. */
  readonly numeradas: number;
  /** Estado del generador de llegadas de cada clase. */
  readonly azar: Readonly<Record<Clase, number>>;
  readonly peticiones: readonly Peticion[];
  readonly destinos: Readonly<Record<Destino, EstadoDeDestino>>;
  /** Fallos seguidos de pagos, cuándo fue el último y qué petición está probando suerte. */
  readonly plomos: {
    readonly fallos: number;
    readonly ultimoFallo: number;
    readonly prueba: number | null;
  };
  readonly cuentas: Readonly<Record<Clase, CuentasDeClase>>;
  readonly trabajos: Readonly<Record<Destino, CuentasDeDestino>>;
  /** Llamadas que los plomos no dejaron salir. */
  readonly cortadas: number;
  /** Petición por microsegundo: el área debajo de la curva de las peticiones vivas. */
  readonly area: number;
  /** Lo que han estado dentro las que ya se han ido, servidas o no. */
  readonly estancias: number;
  readonly tramos: readonly Tramo[];
}

export type EstadoDePlomos = 'cerrado' | 'abierto' | 'probando';

export type AccionDeCarga =
  /** Lo siguiente que está previsto. */
  | { readonly tipo: 'sigue' }
  /** Todo lo previsto en los próximos milisegundos, de un golpe. */
  | { readonly tipo: 'adelanta'; readonly ms: number }
  /** El lector estropea o arregla un servicio. */
  | { readonly tipo: 'cambia'; readonly destino: Destino; readonly salud: Salud };

export type MotivoDeFallo = 'plazo' | 'cola-llena' | 'plomos';

interface DePeticion {
  readonly numero: number;
  readonly clase: Clase;
}

export type SucesoDeCarga =
  | (DePeticion & { readonly tipo: 'llega' })
  | (DePeticion & { readonly tipo: 'sin-hilo'; readonly delante: number })
  | (DePeticion & {
      readonly tipo: 'llama';
      readonly destino: Destino;
      readonly intento: number;
      /** Qué se encuentra al llegar: un puesto libre, sitio en la cola, la cola llena o nadie. */
      readonly encuentra: 'puesto' | 'cola' | 'cola-llena' | 'nadie';
      /** Encargos que tiene delante en la cola. */
      readonly delante: number;
    })
  | (DePeticion & {
      readonly tipo: 'empieza';
      readonly destino: Destino;
      readonly intento: number;
      readonly puesto: number;
    })
  | (DePeticion & {
      readonly tipo: 'servida';
      readonly destino: Destino;
      readonly intento: number;
      readonly tardo: number;
    })
  /**
   * El servicio termina algo que ya no espera nadie. Eso no quiere decir que el cliente se haya ido: puede
   * esperar otro intento de lo mismo. `vaPor` es por cuál va, o `null` si ya no está.
   */
  | (DePeticion & {
      readonly tipo: 'para-nadie';
      readonly destino: Destino;
      readonly intento: number;
      readonly gastado: number;
      readonly vaPor: number | null;
    })
  | (DePeticion & {
      readonly tipo: 'salta';
      readonly destino: Destino;
      readonly intento: number;
      readonly vaPor: number | null;
    })
  | (DePeticion & {
      readonly tipo: 'falla-el-intento';
      readonly destino: Destino;
      readonly intento: number;
      readonly motivo: MotivoDeFallo;
      /** El servicio lo tiene todavía entre manos: no se entera de que han dejado de esperarlo. */
      readonly sigueAlli: boolean;
    })
  | (DePeticion & { readonly tipo: 'volvera'; readonly intento: number; readonly espera: number })
  | (DePeticion & { readonly tipo: 'se-rinde'; readonly tardo: number })
  | { readonly tipo: 'saltan-los-plomos'; readonly fallos: number; readonly descanso: number }
  /** Con los plomos ya saltados falla una llamada que había salido antes, y el descanso empieza de nuevo. */
  | (DePeticion & { readonly tipo: 'descansa-de-nuevo'; readonly descanso: number })
  | (DePeticion & { readonly tipo: 'prueba-suerte' })
  /** Llega una respuesta buena: la de la llamada de prueba, o la de una que había salido antes del salto. */
  | { readonly tipo: 'vuelve-la-luz'; readonly eraLaPrueba: boolean }
  | {
      readonly tipo: 'cambia';
      readonly destino: Destino;
      readonly salud: Salud;
      /** Encargos que se pierden al apagarse. */
      readonly perdidos: number;
    }
  /** Llega la hora de una avería prevista y el servicio ya estaba así, porque el lector se ha adelantado. */
  | { readonly tipo: 'ya-estaba'; readonly destino: Destino; readonly salud: Salud }
  | {
      readonly tipo: 'pasa-el-tiempo';
      readonly desde: number;
      readonly hasta: number;
      readonly servidas: number;
      readonly fallidas: number;
    }
  | { readonly tipo: 'no-procede'; readonly porque: string };
