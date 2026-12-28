/**
 * Una llamada remota paquete a paquete, con el protocolo del ejemplo `protocolo/`. Lo que hace cada máquina cuando le
 * llega algo o le suena la alarma está en `maquinas.ts`. Aquí está lo que sabe cada una y lo que queda por ocurrir.
 */
export type Quien = 'cliente' | 'servidor';
export type Clase = 'llamada' | 'resultado' | 'acuse' | 'sondeo' | 'rechazo';

/** Con qué se distingue una llamada de las otras de esa máquina. */
export interface Cual {
  readonly conversacion: number;
  readonly numero: number;
}

export interface Paquete extends Cual {
  readonly clase: Clase;
  readonly pideAcuse: boolean;
  /** El que tenía la taquilla cuando el cliente preguntó por ella. */
  readonly identificador: number;
  /** Quién compra, si es una llamada. */
  readonly nombre: string | null;
  /** La butaca vendida, si es un resultado. */
  readonly butaca: number | null;
}

/**
 * Qué ha sido de un paquete. Con `nadie`, ha llegado a una máquina apagada. Con `tirado`, a quien lo recibe no le sirve.
 * Con `falta-otra`, su copia está al caer.
 */
export type Suerte = 'en-camino' | 'llega' | 'tirado' | 'se-pierde' | 'falta-otra' | 'dos-veces' | 'nadie';

export interface Envio {
  readonly tipo: 'envio';
  /** El primero que cruza la red es el 1. */
  readonly envio: number;
  readonly de: Quien;
  readonly hora: number;
  readonly paquete: Paquete;
  readonly suerte: Suerte;
}

/** Lo que ha ocurrido en la red, por orden. */
export type Renglon =
  Envio | { readonly tipo: 'se-apaga' | 'vuelve'; readonly quien: Quien; readonly hora: number };

export interface Llamada extends Cual {
  readonly nombre: string;
  /** Veces seguidas que ha repetido sin tener noticias. */
  readonly intentos: number;
  /** Lo que espera entre dos sondeos. Con 0, todavía no sabe si la llamada ha llegado. */
  readonly sondeo: number;
  readonly acabada: boolean;
}

export interface Cliente {
  readonly conversacion: number;
  readonly numero: number;
  /** El de la taquilla cuando preguntó por ella, al arrancar. */
  readonly identificador: number;
  readonly llamada: Llamada | null;
}

/** La fila que el servidor guarda de este cliente: su última llamada. */
export interface Fila extends Cual {
  readonly identificador: number;
  readonly butaca: number;
  readonly resultado: 'en-ello' | 'guardado' | 'tirado';
  /** Veces que lo ha repetido porque nadie se lo confirmaba. */
  readonly veces: number;
}

export interface Servidor {
  /** Sale del reloj, y cambia cada vez que arranca. */
  readonly identificador: number;
  readonly ultima: Fila | null;
}

/** Lo que le han dicho a quien compraba. Sin butaca, no sabe si tiene entrada. */
export interface Dicho {
  readonly nombre: string;
  readonly butaca: number | null;
}

export interface Reglas {
  readonly conConversacion: boolean;
  /** Si el servidor mira en su tabla antes de ejecutar nada. */
  readonly conTabla: boolean;
  /** Si comprueba que el identificador del paquete es el suyo de ahora. */
  readonly comprueba: boolean;
  /** Milisegundos que tarda en vender una entrada. */
  readonly tarda: number;
}

export type DeFuera =
  | { readonly tipo: 'compra'; readonly nombre: string; readonly hora: number }
  | { readonly tipo: 'se-apaga' | 'vuelve'; readonly quien: Quien; readonly hora: number };
/** Lo primero de la cola: un paquete que llega o se pierde, o una alarma que suena. */
export interface DeLaRed {
  readonly tipo: 'llega' | 'se-pierde' | 'dos-veces' | 'suena';
}
export type Accion = DeFuera | DeLaRed;

/** Lo que el lector puede estropear, y cuántas veces. */
export interface Averias {
  readonly paquetes: boolean;
  readonly cliente: number;
  readonly servidor: number;
}

export interface Configuracion {
  readonly reglas: Reglas;
  readonly compradores: readonly string[];
  readonly averias: Averias;
  /** Las compras y los apagones que hay si nadie dice otra cosa. */
  readonly guion: readonly DeFuera[];
  /** Los envíos que se pierden si nadie dice otra cosa, contando desde 1. */
  readonly sePierden: readonly number[];
}

/** Lo que está por llegar o por sonar. A la misma hora, primero lo que se puso antes. */
export interface Pendiente {
  readonly hora: number;
  readonly turno: number;
  readonly que:
    | { readonly tipo: 'entrega'; readonly envio: number; readonly copia: boolean }
    | { readonly tipo: 'alarma'; readonly de: Quien };
}

export interface Estado {
  readonly reglas: Reglas;
  readonly averias: Averias;
  readonly sePierden: readonly number[];
  readonly guion: readonly DeFuera[];
  readonly compradores: readonly string[];
  /** Los que faltan por comprar, por orden. */
  readonly faltan: readonly string[];
  readonly ahora: number;
  /** `null` si está apagada. */
  readonly cliente: Cliente | null;
  readonly servidor: Servidor | null;
  readonly arranques: Readonly<Record<Quien, number>>;
  /** A nombre de quién está cada butaca, empezando por la 1. Está en el disco, y un apagón no la borra. */
  readonly vendidas: readonly string[];
  readonly dichos: readonly Dicho[];
  readonly diario: readonly Renglon[];
  readonly cola: readonly Pendiente[];
  readonly turno: number;
}

/** Lo que ocurre al llegar un paquete a una máquina encendida. */
export type AlLlegar =
  | {
      readonly tipo: 'ejecuta';
      readonly cual: string;
      readonly nombre: string;
      readonly butaca: number;
      /** Si es una repetición y el servidor no lo mira. */
      readonly otraVez: boolean;
    }
  | { readonly tipo: 'vieja'; readonly cual: string; readonly ultima: string }
  | {
      readonly tipo: 'repetida';
      readonly cual: string;
      readonly resultado: Fila['resultado'];
      readonly butaca: number;
    }
  | { readonly tipo: 'rechaza'; readonly trae: number; readonly tiene: number }
  | { readonly tipo: 'confirmado'; readonly cual: string }
  | { readonly tipo: 'sin-fila'; readonly cual: string }
  | { readonly tipo: 'le-dicen'; readonly nombre: string; readonly butaca: number; readonly cual: string }
  | { readonly tipo: 'ya-lo-tenia'; readonly confirma: boolean }
  | { readonly tipo: 'esta-en-ello'; readonly espera: number }
  | { readonly tipo: 'rechazada'; readonly nombre: string }
  | { readonly tipo: 'de-otra'; readonly cual: string }
  | { readonly tipo: 'se-pierde' | 'nadie'; readonly clase: Clase; readonly cual: string };

export type Suceso =
  | (AlLlegar & { readonly envio: number })
  | { readonly tipo: 'compra'; readonly nombre: string; readonly cual: string }
  | { readonly tipo: 'contesta'; readonly cual: string; readonly butaca: number }
  | { readonly tipo: 'recuerda'; readonly cual: string }
  | { readonly tipo: 'olvida' }
  | { readonly tipo: 'repite'; readonly cual: string }
  | { readonly tipo: 'pregunta'; readonly cual: string }
  | { readonly tipo: 'se-rinde'; readonly nombre: string }
  | { readonly tipo: 'se-apaga'; readonly quien: Quien; readonly aMedias: string | null }
  | {
      readonly tipo: 'vuelve';
      readonly quien: Quien;
      /** `null` si no lleva identificador de conversación. */
      readonly conversacion: number | null;
      readonly identificador: number;
    }
  | { readonly tipo: 'no-procede' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** Cómo se escribe una llamada: «2·1» es la 1 de la conversación 2. Sin conversación, solo el número. */
export const escrita = ({ conConversacion }: Reglas, { conversacion, numero }: Cual): string =>
  conConversacion ? `${conversacion}·${numero}` : String(numero);

export const esLaMisma = (una: Cual, otra: Cual): boolean =>
  una.conversacion === otra.conversacion && una.numero === otra.numero;
export const esAnterior = (una: Cual, otra: Cual): boolean =>
  una.conversacion < otra.conversacion ||
  (una.conversacion === otra.conversacion && una.numero < otra.numero);

export const elOtro = (quien: Quien): Quien => (quien === 'cliente' ? 'servidor' : 'cliente');
export const losEnvios = ({ diario }: Pick<Estado, 'diario'>): readonly Envio[] =>
  diario.filter((renglon) => renglon.tipo === 'envio');
export const estaEsperando = (cliente: Cliente | null): boolean => cliente?.llamada?.acabada === false;

/** A qué hora le suena la alarma a una máquina. */
export const alarmaDe = ({ cola }: Pick<Estado, 'cola'>, quien: Quien): number | null =>
  cola.find(({ que }) => que.tipo === 'alarma' && que.de === quien)?.hora ?? null;

const PRIMER_IDENTIFICADOR = 1000;
/** El reloj del servidor va en segundos, y entre un arranque y el siguiente ha avanzado. */
export const identificadorTras = (arranques: number): number => PRIMER_IDENTIFICADOR + 60 * arranques;

export const iniciar = ({ reglas, compradores, averias, guion, sePierden }: Configuracion): Estado => ({
  reglas,
  averias,
  sePierden,
  guion,
  compradores,
  faltan: compradores,
  ahora: 0,
  cliente: { conversacion: 1, numero: 0, identificador: PRIMER_IDENTIFICADOR, llamada: null },
  servidor: { identificador: PRIMER_IDENTIFICADOR, ultima: null },
  arranques: { cliente: 0, servidor: 0 },
  vendidas: [],
  dichos: [],
  diario: [],
  cola: [],
  turno: 0,
});
