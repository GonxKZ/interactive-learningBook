import type { Disco } from './acciones.ts';
import type { MensajeDeRaft } from './estado.ts';
import type { Carga, Efecto, Entrada, IdServidor, MotivoDeNegativa, Papel } from './reglas.ts';

export interface MensajeContado extends Pick<MensajeDeRaft, 'id' | 'de' | 'a' | 'carga'> {
  /** Si ha salido y ha desaparecido en el mismo paso: no llega a haber una pieza que señalar. */
  readonly fugaz?: true;
}

/** Un mensaje que sale y se pierde en el mismo instante. Quien lo manda no se entera. */
export interface NoLlega {
  readonly a: IdServidor;
  readonly carga: Carga;
  readonly porque: 'cable-cortado' | 'esta-apagado';
}

export type MotivoDeRechazo =
  | 'no-esta'
  | 'esta-apagado'
  | 'esta-encendido'
  | 'no-es-lider'
  | 'ya-es-lider'
  | 'es-el-mismo'
  | 'no-llega'
  | 'no-hay-cable'
  | 'ya-esta-cortado'
  | 'no-esta-cortado'
  | 'no-esta-de-camino'
  | 'no-hay-reloj'
  | 'retraso-imposible'
  | 'va-por-mensajes'
  | 'no-queda-nada';

export type ResultadoDeCopia =
  | {
      readonly tipo: 'guarda';
      /** Hasta qué posición son iguales los dos registros después de esto. */
      readonly coinciden: number;
      readonly borradas: readonly Entrada[];
      readonly nuevas: readonly Entrada[];
      /** Lo que cada uno ha sabido confirmado, y ha aplicado, con este mensaje. */
      readonly enElSeguidor: readonly Entrada[];
      readonly enElLider: readonly Entrada[];
    }
  | {
      readonly tipo: 'no-casa';
      readonly posicion: number;
      readonly pedido: number;
      readonly tiene: number | null;
    }
  | { readonly tipo: 'lider-viejo'; readonly mandato: number };

export type SucesoDeRaft =
  | {
      readonly tipo: 'se-presenta';
      readonly servidor: IdServidor;
      readonly mandato: number;
      /** Ya era candidato: su elección se quedó sin ganador. */
      readonly repite: boolean;
      readonly adelantado: boolean;
      readonly gana: boolean;
      readonly mensajes: readonly MensajeContado[];
      readonly noLlegan: readonly NoLlega[];
    }
  | {
      readonly tipo: 'late';
      readonly lider: IdServidor;
      readonly adelantado: boolean;
      readonly mensajes: readonly MensajeContado[];
      readonly noLlegan: readonly NoLlega[];
    }
  | {
      readonly tipo: 'llega';
      readonly mensaje: MensajeContado;
      readonly efecto: Efecto;
      /** Qué era quien lo recibe, si al verlo ha pasado a seguidor. */
      readonly deja: Papel | null;
      readonly mandatoAnterior: number;
      readonly mandato: number;
      /** El mensaje con el que contesta. */
      readonly contesta: string | null;
      readonly noLlegan: readonly NoLlega[];
    }
  | { readonly tipo: 'no-hay-nadie'; readonly mensaje: MensajeContado }
  | { readonly tipo: 'se-pierde'; readonly mensaje: MensajeContado; readonly aposta: boolean }
  | { readonly tipo: 'se-retrasa'; readonly mensaje: MensajeContado; readonly ms: number }
  | { readonly tipo: 'se-duplica'; readonly mensaje: MensajeContado; readonly copia: string }
  | {
      readonly tipo: 'apunta';
      readonly lider: IdServidor;
      readonly orden: number;
      readonly posicion: number;
      readonly mandato: number;
      readonly aplicadas: readonly Entrada[];
      readonly mensajes: readonly MensajeContado[];
      readonly noLlegan: readonly NoLlega[];
    }
  | {
      readonly tipo: 'se-apaga';
      readonly servidor: IdServidor;
      readonly papel: Papel;
      readonly mandato: number;
      /** Si se vuelve a encender en el mismo paso. */
      readonly vuelve: boolean;
    }
  | {
      readonly tipo: 'se-enciende';
      readonly servidor: IdServidor;
      readonly disco: Disco;
      readonly mandato: number;
      readonly voto: IdServidor | null;
      readonly entradas: number;
      readonly olvidaElVoto: boolean;
      readonly olvidaElRegistro: boolean;
      /** Las piezas suyas que ya no son como antes de este paso. */
      readonly cambian: readonly string[];
    }
  | {
      readonly tipo: 'se-cortan';
      readonly cables: readonly string[];
      /** Quién queda a cada lado, si se ha partido la red entera. */
      readonly lados: readonly [readonly IdServidor[], readonly IdServidor[]] | null;
      readonly perdidos: readonly MensajeContado[];
    }
  | {
      readonly tipo: 'se-reparan';
      readonly cables: readonly string[];
      /** Si ya no queda ninguno cortado. */
      readonly enteros: boolean;
    }
  | {
      readonly tipo: 'eleccion';
      readonly candidato: IdServidor;
      readonly mandato: number;
      readonly intentos: number;
      readonly votan: readonly IdServidor[];
      readonly niegan: readonly { readonly de: IdServidor; readonly motivo: MotivoDeNegativa }[];
      /** A los que no les ha llegado la petición. */
      readonly callan: readonly IdServidor[];
      readonly necesita: number;
      readonly gana: boolean;
      /** Los líderes de antes que se han enterado de que ya no lo son. */
      readonly depuestos: readonly IdServidor[];
      /** Los que también eran candidatos y dejan de serlo. */
      readonly retirados: readonly IdServidor[];
    }
  | {
      readonly tipo: 'copia';
      readonly lider: IdServidor;
      readonly seguidor: IdServidor;
      readonly mandato: number;
      readonly entradas: readonly Entrada[];
      readonly resultado: ResultadoDeCopia;
      /** Qué era quien la recibe, si al verla ha pasado a seguidor. */
      readonly deja: Papel | null;
      /** El seguidor ya iba por el mandato de quien le manda. */
      readonly eraDelMismo: boolean;
      /** El mandato que ve el líder en la respuesta, si por él deja de serlo. */
      readonly seRetiraPor: number | null;
    }
  /** Los latidos sin novedad que han llegado desde el paso anterior. */
  | {
      readonly tipo: 'rutina';
      readonly atendidos: readonly IdServidor[];
      /** A quienes les han llegado otra vez entradas que ya tenían. */
      readonly repetidos: readonly IdServidor[];
      readonly callados: readonly IdServidor[];
    }
  | { readonly tipo: 'silencio' }
  | {
      readonly tipo: 'no-procede';
      readonly motivo: MotivoDeRechazo;
      readonly servidor: IdServidor | null;
    };
