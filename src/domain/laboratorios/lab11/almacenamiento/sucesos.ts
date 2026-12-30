import type { PaginaEscrita, Rehecho } from './arbol.ts';
import type { Escritura, Operacion } from './comun.ts';
import type { Mirada } from './lsm.ts';

/** Una página que ha salido de la caché, y lo que hubo que escribir para dejarla ir. */
export interface Salida {
  readonly pagina: number;
  readonly escrita: PaginaEscrita | null;
}

export type MotivoDeRechazo =
  'no-hay-luz' | 'ya-hay-luz' | 'esta-ocupado' | 'nada-que-guardar' | 'clave-rara' | 'no-se-escribe';

/** Lo que hace una fusión o un volcado, dicho en cantidades. */
export interface ResumenDeObra {
  readonly causa: 'volcado' | 'fusion' | 'mudanza';
  readonly desde: number;
  readonly hasta: number;
  readonly entran: readonly number[];
  readonly salen: readonly number[];
  /** Escrituras que llevan las tablas nuevas, versiones viejas que se han quedado por el camino, y lápidas. */
  readonly escrituras: number;
  readonly tiradas: number;
  readonly lapidas: number;
  readonly bytes: number;
  /** Un volcado: si no cabía nada más en memoria, o lo ha pedido el lector antes. */
  readonly llena: boolean;
}

export type SucesoDeAlmacen =
  /** Árbol: se baja a una página buscando una clave. */
  | {
      readonly tipo: 'visita';
      readonly clave: number;
      readonly pagina: number;
      readonly hoja: boolean;
      readonly acierto: boolean;
      readonly salen: readonly Salida[];
    }
  /** Árbol: la hoja cambia en la caché. Si había que dividirla, cambian más páginas y nacen otras. */
  | {
      readonly tipo: 'cambia';
      readonly escritura: Escritura;
      readonly hoja: number;
      /** Si la clave ya estaba en la hoja, y si el disco tiene alguna versión suya. */
      readonly estaba: boolean;
      readonly enDisco: boolean;
      readonly cambiadas: readonly number[];
      readonly nuevas: readonly number[];
    }
  /** El apunte está en el disco y se contesta al cliente. */
  | {
      readonly tipo: 'confirma';
      readonly escritura: Escritura;
      /** Bytes que ha costado apuntarlo; 0, si se contesta sin apuntar. */
      readonly bytes: number;
      /** Páginas enteras que lleva el apunte. */
      readonly paginas: number;
      /** Escrituras que hay en la memtable, y las que caben; `null` en el árbol. */
      readonly memtable: { readonly hay: number; readonly caben: number } | null;
    }
  /** LSM: se busca una clave en memoria y luego en cada tabla. */
  | {
      readonly tipo: 'mira-memtable';
      readonly clave: number;
      readonly esta: boolean;
      /** Cuántas tablas hay para seguir buscando. */
      readonly tablas: number;
    }
  | {
      readonly tipo: 'mira-tabla';
      readonly clave: number;
      readonly tabla: number;
      readonly nivel: number;
      readonly mirada: Mirada;
      readonly paginas: number;
    }
  /** La respuesta a una consulta de un tramo. */
  | {
      readonly tipo: 'responde-tramo';
      readonly desde: number;
      readonly hasta: number;
      readonly cuantas: number;
      readonly leidas: number;
      /** Claves que ha contestado mal. */
      readonly mal: number;
    }
  | {
      readonly tipo: 'responde';
      readonly clave: number;
      /** La versión encontrada, o `null` si se contesta que no está. */
      readonly version: number | null;
      /** La que tenía que haber encontrado. */
      readonly debia: number | null;
      readonly leidas: number;
    }
  /** Varias operaciones de una vez, cuando la escena no va paso a paso. */
  | {
      readonly tipo: 'tanda';
      /** Si ha sido una sola, cuál. */
      readonly unica: Operacion | null;
      readonly escrituras: number;
      readonly borrados: number;
      readonly consultas: number;
      readonly leidas: number;
      readonly escritas: number;
      readonly nuevas: number;
      readonly mal: number;
    }
  | { readonly tipo: 'escribe-pagina'; readonly escrita: PaginaEscrita; readonly quedan: number }
  | { readonly tipo: 'cierra-control'; readonly apuntes: number }
  /** Un punto de control entero. */
  | { readonly tipo: 'controla'; readonly paginas: readonly number[]; readonly apuntes: number }
  | { readonly tipo: 'escribe-tablas'; readonly obra: ResumenDeObra }
  | { readonly tipo: 'estrena'; readonly obra: ResumenDeObra }
  | { readonly tipo: 'tira'; readonly obra: ResumenDeObra }
  /** Una fusión o un volcado enteros. */
  | { readonly tipo: 'reordena'; readonly obra: ResumenDeObra }
  | {
      readonly tipo: 'se-va-la-luz';
      /** Cuántos apuntes habían llegado al registro por delante de la página que se queda a medias. */
      readonly porDelante: number;
      /** Los números de los apuntes que estaban en memoria y no habían llegado al registro. */
      readonly sinApuntar: readonly number[];
      /** La página que se ha quedado a medio escribir. */
      readonly aMedias: number | null;
      /** Páginas con cambios, o escrituras de la memtable, que solo estaban en memoria. */
      readonly enMemoria: number;
      readonly motor: 'arbol' | 'lsm';
      /** La escritura que nadie llegó a contestar. */
      readonly sinContestar: Escritura | null;
    }
  | { readonly tipo: 'vuelve-la-luz'; readonly apuntes: number; readonly sobran: readonly number[] }
  | {
      readonly tipo: 'rehace';
      readonly escritura: Escritura;
      readonly lsn: number;
      readonly como: Rehecho;
      readonly quedan: number;
    }
  | { readonly tipo: 'recupera-memtable'; readonly apuntes: number }
  | { readonly tipo: 'pide'; readonly operacion: Operacion }
  | { readonly tipo: 'no-procede'; readonly motivo: MotivoDeRechazo };
