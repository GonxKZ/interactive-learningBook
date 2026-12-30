/** Lo que ocurre en cada paso de las cinco maneras, con los datos que hacen falta para contarlo. */
import type { PasoGrabado } from '../comun/grabadora.ts';
import type { Cabecera, Forma, GrabadoraDeIntervalos, Operacion, Tramo } from './modelo.ts';

/** Lo que el programa lleva en registros y se enseña: la suma y por dónde va. */
export type Registro = 'suma' | 'indice';

/** Una casilla que se suma a la pregunta, con lo que guarda. */
export interface Tomada {
  readonly casilla: number;
  readonly valor: number;
  readonly cubre: Tramo;
}

type DeLasSeguidas =
  /** Suma los números de una línea, o los que hagan falta de ella. */
  | {
      readonly tipo: 'suma-seguidas';
      /** La primera casilla y la última. */
      readonly desde: number;
      readonly hasta: number;
      readonly suman: number;
      readonly lleva: number;
      readonly registros: readonly Registro[];
    }
  | {
      readonly tipo: 'cambia-seguidas';
      readonly desde: number;
      readonly hasta: number;
      /** Lo que gana la primera y lo que gana la última. */
      readonly ganan: readonly [number, number];
    }
  /** La tabla de sumas responde con una resta. */
  | {
      readonly tipo: 'lee-prefijo';
      readonly casilla: number;
      readonly valor: number;
      readonly registros: readonly Registro[];
    }
  | {
      readonly tipo: 'resta-prefijo';
      readonly casilla: number;
      readonly valor: number;
      readonly lleva: number;
      readonly registros: readonly Registro[];
    };

interface DelFenwick {
  readonly tipo: 'toma';
  readonly tomada: Tomada;
  /** Si se suma o se resta. */
  readonly signo: 1 | -1;
  readonly lleva: number;
  /** La casilla que queda al quitar el uno más bajo. 0 si no queda ninguna. */
  readonly siguiente: number;
  /** Si acaba de sumar y ahora toca restar, desde qué casilla. 0 si no hay que restar nada. */
  readonly luegoResta: number;
  /** Si ya se había sumado en esta misma pregunta. */
  readonly yaSumada: boolean;
  readonly registros: readonly Registro[];
}

/** Cambiar las casillas en las que cuenta un elemento. Vale para el de Fenwick y para el de segmentos. */
type DeSubir =
  | {
      readonly tipo: 'cambia';
      readonly en: 'fenwick' | 'segmentos';
      readonly casilla: number;
      readonly cubre: Tramo;
      /** Cómo queda. */
      readonly valor: number;
      readonly cuanto: number;
      /** 0 si ya no hay más. */
      readonly siguiente: number;
      readonly registros: readonly Registro[];
    }
  /** Todas las de un elemento en un paso, cuando se cambian muchos elementos. */
  | {
      readonly tipo: 'cambia-uno';
      readonly elemento: number;
      readonly casillas: readonly number[];
      readonly cuanto: number;
    };

interface DeLosSegmentos {
  readonly tipo: 'piso';
  /** Las casillas de los dos extremos en este piso. */
  readonly izquierda: number;
  readonly derecha: number;
  readonly tomaIzquierda: Tomada | null;
  readonly tomaDerecha: Tomada | null;
  readonly lleva: number;
  /** Los extremos en el piso de encima, o `null` si ya está todo. */
  readonly siguen: readonly [number, number] | null;
  readonly registros: readonly Registro[];
}

type DeLasNotas =
  /** La casilla no entra entera en lo que se pide, y hay que bajar. */
  | {
      readonly tipo: 'baja';
      readonly casilla: number;
      readonly cubre: Tramo;
      /** Las casillas de debajo por las que sigue. */
      readonly sigue: readonly number[];
    }
  /** Antes de bajar, pasa la nota a las dos de debajo. */
  | {
      readonly tipo: 'reparte';
      readonly casilla: number;
      readonly cubre: Tramo;
      readonly nota: number;
      /** Lo que gana la suma de cada una de las dos. */
      readonly ganan: number;
      /** Si las de debajo son elementos sueltos, que no llevan nota. */
      readonly sueltas: boolean;
      readonly sigue: readonly number[];
    }
  | {
      readonly tipo: 'toma-entera';
      readonly tomada: Tomada;
      readonly lleva: number;
      readonly registros: readonly Registro[];
    }
  | {
      readonly tipo: 'apunta';
      readonly casilla: number;
      readonly cubre: Tramo;
      readonly cuanto: number;
      /** Lo que gana su suma. */
      readonly gana: number;
      /** La nota que queda, o `null` si es un elemento suelto. */
      readonly nota: number | null;
    }
  | { readonly tipo: 'rehace'; readonly casilla: number; readonly valor: number };

export type Hecho = DeLasSeguidas | DelFenwick | DeSubir | DeLosSegmentos | DeLasNotas;
export type Paso = PasoGrabado<Hecho, Cabecera>;

export type Resultado = { readonly tipo: 'suma'; readonly valor: number } | { readonly tipo: 'anadido' };

/** Cómo responde y cómo cambia cada una. Las dos cierran sus pasos. */
export interface Manera {
  readonly preguntar: (g: GrabadoraDeIntervalos<Hecho>, forma: Forma, tramo: Tramo) => number;
  readonly anadir: (g: GrabadoraDeIntervalos<Hecho>, forma: Forma, operacion: Operacion) => void;
}
