/**
 * El estado de la mesa `coma-flotante`: un programa corto, sus variables y la cuenta que está a medias.
 *
 * Cada variable guarda dos cosas: los bits que tendría de verdad y el número que tendría si nunca se
 * hubiera redondeado nada desde lo que se escribió. La diferencia entre los dos es el error acumulado.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Avisos, Etapa, Operacion } from '../comun/camino.ts';
import type { Modo, NombreDeFormato, Orden } from '../comun/flotante.ts';
import type { Racional } from '../comun/racional.ts';

/** Un número escrito en el programa, como `0.1`. El nombre, en minúsculas y cifras; `1` vale como nombre. */
export interface Dato {
  readonly nombre: string;
  readonly texto: string;
}

export type Linea =
  /** `s = a + b` */
  | {
      readonly clase: 'cuenta';
      readonly en: string;
      readonly operacion: Operacion;
      readonly a: string;
      readonly b: string;
    }
  /** `s = t` */
  | { readonly clase: 'copia'; readonly en: string; readonly de: string }
  /** `s == c` */
  | { readonly clase: 'compara'; readonly a: string; readonly b: string }
  /** Pasa al patrón de bits siguiente, tantas veces como se diga. */
  | { readonly clase: 'siguiente'; readonly en: string; readonly veces: number };

export interface ConfiguracionDeFlotante {
  readonly formato: NombreDeFormato;
  readonly modo: Modo;
  /** Con `false`, los subnormales entran y salen como ceros. */
  readonly subnormales: boolean;
  /** Con `true`, cada cuenta va etapa a etapa; con `false`, de una vez. */
  readonly porDentro: boolean;
  readonly datos: readonly Dato[];
  readonly lineas: readonly Linea[];
}

export interface VariableViva {
  readonly nombre: string;
  /** Lo que se escribió en el programa, si es un dato. */
  readonly escrito: string | null;
  /** `null` mientras ninguna línea le ha dado un valor. */
  readonly patron: bigint | null;
  /** Lo que valdría sin haber redondeado nunca; `null` si no hay tal número. */
  readonly exacto: Racional | null;
}

/** La última cuenta que ha empezado. Se queda a la vista hasta que empieza otra. */
export interface CuentaViva {
  readonly linea: number;
  readonly a: bigint;
  readonly b: bigint;
  /** Etapas que ya se han hecho. */
  readonly hechas: number;
}

export interface EstadoDeFlotante extends ConfiguracionDeFlotante {
  /** La línea que toca. Al acabar el programa, el número de líneas. */
  readonly linea: number;
  /** Veces que se ha hecho ya la línea que toca, si se repite. */
  readonly vueltas: number;
  readonly variables: readonly VariableViva[];
  /** Lo que ha contestado cada comparación, por líneas; `null` en las demás y en las que no han llegado. */
  readonly respuestas: readonly (boolean | null)[];
  readonly cuenta: CuentaViva | null;
  /** Se van juntando desde el principio y nadie los apaga, como en el procesador. */
  readonly avisos: Avisos;
}

export type AccionDeFlotante =
  | { readonly tipo: 'paso' }
  /** Acaba la línea que toca. */
  | { readonly tipo: 'terminar-linea' }
  | { readonly tipo: 'reiniciar' }
  | { readonly tipo: 'escribir'; readonly nombre: string; readonly texto: string }
  | { readonly tipo: 'alternar-bit'; readonly nombre: string; readonly posicion: number }
  | { readonly tipo: 'cambiar-operacion'; readonly linea: number; readonly operacion: Operacion }
  | { readonly tipo: 'cambiar-modo'; readonly modo: Modo }
  | { readonly tipo: 'cambiar-subnormales'; readonly subnormales: boolean };

/** Lo que hace falta para contar una cuenta con los nombres del programa. */
export interface Contexto {
  readonly formato: NombreDeFormato;
  readonly modo: Modo;
  readonly operacion: Operacion;
  readonly a: string;
  readonly b: string;
  readonly en: string;
}

type Hecho =
  | { readonly tipo: 'etapa'; readonly contexto: Contexto; readonly etapa: Etapa }
  | {
      readonly tipo: 'guardada';
      readonly formato: NombreDeFormato;
      readonly linea: Linea;
      readonly nombre: string;
      readonly patron: bigint;
      readonly exacto: Racional | null;
    }
  | {
      readonly tipo: 'comparada';
      readonly formato: NombreDeFormato;
      readonly linea: Linea;
      readonly a: bigint;
      readonly b: bigint;
      readonly orden: Orden;
      /** Algún operando era subnormal y se ha tomado por cero. */
      readonly volcado: boolean;
    }
  | {
      readonly tipo: 'siguiente';
      readonly formato: NombreDeFormato;
      readonly nombre: string;
      readonly patron: bigint;
    }
  | {
      readonly tipo: 'dato-cambiado';
      readonly formato: NombreDeFormato;
      readonly nombre: string;
      /** El bit que se ha pulsado, o `null` si se ha escrito el número. */
      readonly posicion: number | null;
      readonly patron: bigint;
      readonly exacto: Racional | null;
    }
  | { readonly tipo: 'operacion-elegida'; readonly linea: Linea }
  | { readonly tipo: 'modo-elegido'; readonly modo: Modo }
  | { readonly tipo: 'subnormales-elegidos'; readonly subnormales: boolean }
  | { readonly tipo: 'desde-el-principio' }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

export type SucesoDeFlotante = Hecho & { readonly piezas?: readonly IdPieza[] };
