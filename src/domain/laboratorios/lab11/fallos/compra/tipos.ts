/**
 * Una compra que pasa por cuatro servicios, cada uno con sus propios datos y sin una transacción que los
 * abarque a todos. Es una saga (Garcia-Molina y Salem, 1987): cada paso tiene otro que lo compensa, y si uno
 * falla se compensan los anteriores, del último al primero.
 */

/** En el orden en que la compra los recorre. */
export const SERVICIOS = ['pedidos', 'almacen', 'pagos', 'envios'] as const;
export type Servicio = (typeof SERVICIOS)[number];

export type ClaseDeMensaje =
  /** Pide a un servicio que haga su parte. */
  | 'haz'
  /** Le pide que la compense. */
  | 'deshaz'
  /** Las tres respuestas. Solo las hay cuando un coordinador las espera. */
  | 'hecho'
  | 'no-puedo'
  | 'deshecho';

/** Un mensaje que ha salido y todavía no ha llegado. */
export interface Mensaje {
  /**
   * `haz-pagos-2`: la segunda vez que se pide a pagos que haga su parte. Si la red lo repite, la copia no es
   * otra petición: `haz-pagos-2-copia-1`.
   */
  readonly id: string;
  readonly clase: ClaseDeMensaje;
  readonly servicio: Servicio;
}

/** Lo que un servicio recuerda de esta compra si guarda la clave con la que le llegó. */
export type Recuerdo = 'nada' | 'hecha' | 'rechazada' | 'anulada';

export interface EstadoDeServicio {
  readonly encendido: boolean;
  /** Veces que ha hecho su parte y veces que la ha compensado. Son apuntes: ninguno se borra. */
  readonly hechas: number;
  readonly compensadas: number;
  readonly recuerdo: Recuerdo;
}

/** Quién decide el paso siguiente: un coordinador, o cada servicio al enterarse de lo que ha hecho otro. */
export type Reparto = 'orquestacion' | 'coreografia';

/** Lo que puede salir mal sin que intervenga el lector. Cada percance gasta uno. */
export interface Percances {
  readonly perdidos: number;
  readonly duplicados: number;
  /** Veces que el coordinador se cansa de esperar una respuesta que todavía estaba en camino. */
  readonly prisas: number;
}

/** Lo que hará el piloto automático con un mensaje concreto cuando lo vea en camino. */
export interface PlanDelPiloto {
  readonly pierde: readonly string[];
  readonly duplica: readonly string[];
  /** Los deja para el final, cuando ya no puede pasar otra cosa. */
  readonly retrasa: readonly string[];
}

export interface ConfiguracionDeCompra {
  readonly modo: 'compra';
  readonly reparto: Reparto;
  /** Cada servicio apunta la clave de la compra y no repite lo que ya hizo. */
  readonly claves: boolean;
  /** Si le piden compensar algo que nunca hizo, apunta que está anulado y ya no lo hará aunque se lo pidan. */
  readonly recuerdaAnuladas: boolean;
  /** Veces que el coordinador pide lo mismo antes de darse por vencido. */
  readonly intentos: number;
  /** Servicios que no pueden hacer su parte: no quedan artículos, la tarjeta no tiene saldo. */
  readonly rechazan: readonly Servicio[];
  readonly apagados: readonly Servicio[];
  readonly percances: Percances;
  readonly piloto: PlanDelPiloto;
  /** Lo que cuesta el artículo, en euros. */
  readonly precio: number;
  /** Lo que tarda un mensaje en llegar y lo que se espera una respuesta, en milisegundos. */
  readonly viajeMs: number;
  readonly plazoMs: number;
}

export type Fase = 'sin-empezar' | 'adelante' | 'atras' | 'completa' | 'anulada';

export interface EstadoDeCompra {
  readonly modo: 'compra';
  readonly configuracion: ConfiguracionDeCompra;
  readonly fase: Fase;
  /** El servicio al que le toca: su lugar en `SERVICIOS`. */
  readonly paso: number;
  /** Veces que se ha pedido lo de este paso. */
  readonly pedidas: number;
  readonly servicios: Readonly<Record<Servicio, EstadoDeServicio>>;
  readonly enCamino: readonly Mensaje[];
  /** Avisos perdidos que la cola de sucesos volverá a mandar. Con coordinador no hay cola que los guarde. */
  readonly guardados: readonly Mensaje[];
  /**
   * Cuántos mensajes de cada clase y servicio han salido ya, y cuántas copias ha hecho la red de cada uno: da
   * el número del siguiente.
   */
  readonly copias: Readonly<Record<string, number>>;
  readonly quedan: Percances;
  /** Milisegundos desde que el cliente pulsó «comprar», contando cada cosa detrás de la otra. */
  readonly ms: number;
}

export type AccionDeCompra =
  | { readonly tipo: 'compra' }
  | { readonly tipo: 'entrega'; readonly mensaje: string }
  | { readonly tipo: 'pierde'; readonly mensaje: string }
  | { readonly tipo: 'duplica'; readonly mensaje: string }
  /** Se acaba el tiempo de espera, y quien esperaba vuelve a pedirlo o se da por vencido. */
  | { readonly tipo: 'vence' }
  | { readonly tipo: 'enciende'; readonly servicio: Servicio }
  | { readonly tipo: 'apaga'; readonly servicio: Servicio };

export type SucesoDeCompra =
  | { readonly tipo: 'compra'; readonly mensaje: Mensaje; readonly reparto: Reparto }
  | { readonly tipo: 'hace'; readonly servicio: Servicio; readonly vez: number; readonly precio: number }
  | {
      readonly tipo: 'compensa';
      readonly servicio: Servicio;
      readonly vez: number;
      readonly precio: number;
      /** Compensa algo que no había hecho: sin la clave, el servicio no puede saberlo. */
      readonly deMas: boolean;
    }
  | { readonly tipo: 'rechaza'; readonly servicio: Servicio }
  /** La clave ya estaba apuntada: no hace nada, y si alguien espera respuesta, repite la que dio. */
  | {
      readonly tipo: 'ya-lo-sabia';
      readonly servicio: Servicio;
      readonly recuerdo: Exclude<Recuerdo, 'nada'>;
      readonly pedian: 'haz' | 'deshaz';
    }
  /** Le piden compensar algo que no consta que hiciera. */
  | { readonly tipo: 'nada-que-compensar'; readonly servicio: Servicio; readonly loApunta: boolean }
  | { readonly tipo: 'sale'; readonly mensaje: Mensaje; readonly reparto: Reparto }
  | { readonly tipo: 'responde'; readonly mensaje: Mensaje }
  /** El coordinador recibe la respuesta que esperaba. */
  | { readonly tipo: 'se-entera'; readonly mensaje: Mensaje }
  /** Una respuesta que el coordinador ya no necesita. */
  | { readonly tipo: 'llega-tarde'; readonly mensaje: Mensaje }
  | {
      readonly tipo: 'se-pierde';
      readonly mensaje: Mensaje;
      readonly reparto: Reparto;
      /**
       * Lo que le falta al coordinador por perderlo: nada, porque ya no esperaba ese mensaje; nada todavía,
       * porque queda otro en camino que le puede traer la respuesta; o la respuesta.
       */
      readonly leFalta: 'nada' | 'queda-otro' | 'la-respuesta';
    }
  | { readonly tipo: 'se-duplica'; readonly mensaje: Mensaje; readonly copia: Mensaje }
  | {
      readonly tipo: 'vence-el-plazo';
      readonly servicio: Servicio;
      readonly pedidas: number;
      readonly seRinde: boolean;
      /** Lo que no llega es la respuesta a una anulación. */
      readonly anulaba: boolean;
      readonly reparto: Reparto;
    }
  | { readonly tipo: 'da-la-vuelta'; readonly servicio: Servicio }
  | { readonly tipo: 'termina'; readonly fase: 'completa' | 'anulada'; readonly reparto: Reparto }
  | { readonly tipo: 'se-enciende' | 'se-apaga'; readonly servicio: Servicio }
  | { readonly tipo: 'no-procede'; readonly porque: string };
