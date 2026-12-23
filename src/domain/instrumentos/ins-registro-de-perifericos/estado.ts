/** El periférico del instrumento, el procesador que le habla y lo que ocurre fuera de los dos. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Orden, Registro, Sentencia } from './programa.ts';
import { compilar } from './programa.ts';

/** Algo que ocurre sin que nuestro programa lo haga. */
export type Externo =
  /** Otra parte del programa enciende sus luces de un tirón, entre dos accesos del nuestro. */
  | { readonly tipo: 'enciende'; readonly bits: number }
  /** Cambia una pata del chip y queda apuntado en AVISOS. */
  | { readonly tipo: 'avisa'; readonly pata: number }
  /** Llega una letra por el cable. */
  | { readonly tipo: 'letra'; readonly letra: number };

export interface Previsto {
  readonly suceso: Externo;
  /** Cuántos accesos hace antes el programa, si el lector no elige otra cosa. */
  readonly tras: number;
}

export interface Configuracion {
  readonly programa: readonly Sentencia[];
  /** Si los registros están declarados con `volatile`. */
  readonly conVolatile: boolean;
  readonly luces: number;
  readonly avisos: number;
  /** La letra que ya estaba esperando al empezar, si había alguna. */
  readonly letra: number | null;
  readonly fuera: readonly Previsto[];
}

/** Lo que ha salido por el bus. Las vueltas de un bucle que leen lo mismo se cuentan juntas. */
export interface Acceso {
  readonly hace: 'leer' | 'escribir';
  readonly registro: Registro;
  readonly valor: number;
  readonly veces: number;
  /** Bits que ha cambiado sin que el programa lo pidiera. */
  readonly pisa: number;
}

export interface Estado {
  readonly programa: readonly Sentencia[];
  readonly conVolatile: boolean;
  /** Cuál es la próxima orden del programa ya compilado. */
  readonly orden: number;
  /** El programa está en un bucle que no vuelve a mirar el registro. */
  readonly atascado: boolean;
  readonly luces: number;
  readonly avisos: number;
  readonly letra: number;
  readonly hayLetra: boolean;
  readonly letrasPerdidas: number;
  /** Lo que valía cada registro cuando el procesador lo leyó por última vez. */
  readonly copias: Readonly<Partial<Record<Registro, number>>>;
  readonly bus: readonly Acceso[];
  readonly porLlegar: readonly Previsto[];
}

export type Suceso = { readonly piezas: readonly IdPieza[] } & (
  | {
      readonly tipo: 'lee';
      readonly registro: Registro;
      readonly valor: number;
      readonly habiaLetra: boolean;
    }
  | {
      readonly tipo: 'pregunta';
      readonly registro: Registro;
      readonly bits: number;
      readonly sale: boolean;
    }
  | {
      readonly tipo: 'decide';
      readonly registro: Registro;
      readonly valor: number;
      readonly sale: boolean;
      /** Si el valor viene de lo que el programa leyó antes. Si no, lo conoce el compilador. */
      readonly conCopia: boolean;
    }
  | {
      readonly tipo: 'escribe';
      readonly registro: Registro;
      readonly valor: number;
      /** Luces que se encienden, luces que se apagan y avisos que se borran porque el programa lo pide. */
      readonly pone: number;
      readonly quita: number;
      readonly pisa: number;
      /** Avisos que el programa quería borrar y siguen ahí, porque su bit iba a 0. */
      readonly siguen: number;
      /** Si el número se ha calculado con lo que se leyó antes. */
      readonly conCopia: boolean;
    }
  | { readonly tipo: 'ocurre'; readonly suceso: Externo; readonly cambia: boolean }
  | { readonly tipo: 'letra-perdida'; readonly letra: number }
  | { readonly tipo: 'atascado'; readonly registro: Registro }
  | { readonly tipo: 'terminado' | 'imposible' }
);

export const BITS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export const bitsDe = (valor: number): readonly number[] => BITS.filter((bit) => (valor & (1 << bit)) !== 0);

export const ordenesDe = ({ programa, conVolatile }: Estado): readonly Orden[] =>
  compilar(programa, conVolatile);

export const ordenActual = (estado: Estado): Orden | undefined => ordenesDe(estado)[estado.orden];

/** Lo que se obtiene al leer un registro ahora. */
export function loQueHay(estado: Estado, registro: Registro): number {
  switch (registro) {
    case 'LUCES':
      return estado.luces;
    case 'PONER':
      return 0;
    case 'AVISOS':
      return estado.avisos;
    case 'ESTADO':
      return estado.hayLetra ? 1 : 0;
    case 'DATO':
      return estado.letra;
  }
}

export const accesosHechos = ({ bus }: Estado): number => bus.reduce((suma, { veces }) => suma + veces, 0);

export const claveDeExterno = (suceso: Externo): string => {
  switch (suceso.tipo) {
    case 'enciende':
      return `enciende-${suceso.bits}`;
    case 'avisa':
      return `avisa-${suceso.pata}`;
    case 'letra':
      return `letra-${suceso.letra}`;
  }
};
