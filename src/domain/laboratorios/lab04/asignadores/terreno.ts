/**
 * Lo que tienen en común los cinco asignadores: un terreno de bytes seguidos, los bloques que han
 * entregado, los huecos que quedan y cada movimiento con el que atienden una petición.
 *
 * Un asignador no cambia de golpe. `pedir` y `liberar` devuelven la lista de movimientos, cada uno con el
 * estado en el que lo deja, para que la mesa los enseñe de uno en uno o todos seguidos.
 */

/** Nombre que da el programa a lo que ha pedido: `a`, `17`. */
export type IdDeBloque = string;

/** Un trozo del terreno. Todos los de un asignador, en orden, lo cubren entero sin pisarse. */
export type Trozo =
  | {
      readonly clase: 'bloque';
      readonly id: IdDeBloque;
      readonly desde: number;
      readonly bytes: number;
      /** Bytes que el asignador guarda delante de los datos. */
      readonly cabecera: number;
      /** Bytes que pidió el programa. */
      readonly pedidos: number;
    }
  | {
      readonly clase: 'hueco';
      readonly desde: number;
      readonly bytes: number;
      /** En glibc, dónde está apuntado: en la caché del hilo, en una lista o en la cima del montón. */
      readonly guardado?: 'cache' | 'lista' | 'cima';
    }
  /** Ya no lo usa nadie, pero el asignador tampoco puede volver a entregarlo. */
  | {
      readonly clase: 'muerto';
      readonly id: IdDeBloque;
      readonly desde: number;
      readonly bytes: number;
    }
  /** Bytes que gasta el propio asignador, o que no le valen para nada. */
  | {
      readonly clase: 'gestion';
      readonly uso: UsoDeGestion;
      readonly desde: number;
      readonly bytes: number;
    };

export type UsoDeGestion = 'alineacion' | 'sobra' | 'datos-del-slab' | 'color' | 'borde' | 'cache-del-hilo';

/** Lo que ocurre en un movimiento. Las posiciones son bytes contados desde el principio del terreno. */
export type Hecho =
  | {
      readonly tipo: 'redondea';
      readonly id: IdDeBloque;
      readonly pedidos: number;
      readonly bytes: number;
      readonly porque: 'cabecera' | 'potencia';
    }
  | {
      readonly tipo: 'mira';
      readonly desde: number;
      readonly bytes: number;
      readonly necesita: number;
      readonly veredicto: 'pequeno' | 'sirve' | 'apuntado' | 'descartado';
    }
  | {
      readonly tipo: 'parte';
      readonly desde: number;
      readonly bytes: number;
      /** Bytes que quedan libres detrás. */
      readonly resto: number;
      readonly en: 'justo' | 'mitades';
    }
  | {
      readonly tipo: 'entrega';
      readonly id: IdDeBloque;
      readonly desde: number;
      readonly bytes: number;
      readonly cabecera: number;
      readonly pedidos: number;
      /** En un slab, el objeto ya se había usado antes y no hace falta prepararlo. */
      readonly yaConstruido?: true;
    }
  | {
      readonly tipo: 'no-cabe';
      readonly id: IdDeBloque;
      readonly pedidos: number;
      readonly necesita: number;
      readonly libres: number;
      readonly mayor: number;
      readonly porque: 'sin-sitio' | 'talla';
    }
  | {
      readonly tipo: 'suelta';
      readonly id: IdDeBloque;
      readonly desde: number;
      readonly bytes: number;
    }
  | {
      readonly tipo: 'funde';
      readonly lado: 'delante' | 'detras';
      readonly desde: number;
      readonly bytes: number;
    }
  | {
      readonly tipo: 'no-funde';
      readonly lado: 'delante' | 'detras';
      readonly porque: 'ocupado' | 'borde' | 'sin-fusion';
    }
  | { readonly tipo: 'junta'; readonly desde: number; readonly bytes: number }
  | {
      readonly tipo: 'pareja-ocupada';
      readonly desde: number;
      readonly bytes: number;
      readonly pareja: number;
      /** Al otro lado hay un hueco igual de grande, que no es su pareja y no se puede juntar con él. */
      readonly vecinoLibre: boolean;
    }
  | { readonly tipo: 'sin-orden'; readonly bytes: number }
  | {
      readonly tipo: 'muere';
      readonly id: IdDeBloque;
      readonly desde: number;
      readonly bytes: number;
    }
  | { readonly tipo: 'rebobina'; readonly bloques: number; readonly bytes: number }
  | {
      readonly tipo: 'elige-cache';
      readonly id: IdDeBloque;
      readonly pedidos: number;
      readonly cache: string;
      readonly bytes: number;
    }
  | {
      readonly tipo: 'trae-slab';
      readonly cache: string;
      readonly desde: number;
      readonly bytes: number;
      readonly objetos: number;
      readonly color: number;
      /** Si es la caché de un objeto con nombre. En las generales nadie sabe qué se va a guardar. */
      readonly construye: boolean;
    }
  | { readonly tipo: 'cosecha'; readonly cache: string; readonly desde: number; readonly bytes: number }
  | {
      readonly tipo: 'no-lo-tiene';
      readonly id: IdDeBloque;
      readonly porque: 'no-cupo' | 'no-existe';
    }
  | { readonly tipo: 'sin-realloc'; readonly id: IdDeBloque }
  | HechoDeGlibc;

/** Lo que solo pasa en glibc, que tiene una caché por hilo y habla con el sistema operativo. */
export type HechoDeGlibc =
  | { readonly tipo: 'prepara-cache'; readonly bytes: number }
  | { readonly tipo: 'de-la-cache'; readonly desde: number; readonly bytes: number }
  | {
      readonly tipo: 'a-la-cache';
      readonly desde: number;
      readonly bytes: number;
      readonly porque: 'recien-liberado' | 'de-paso';
    }
  | {
      readonly tipo: 'clasifica';
      readonly desde: number;
      readonly bytes: number;
      readonly lista: number;
    }
  | {
      readonly tipo: 'a-una-lista';
      readonly desde: number;
      readonly bytes: number;
      /** `null`: la de los que todavía están sin ordenar. */
      readonly lista: number | null;
    }
  | {
      readonly tipo: 'corta-la-cima';
      readonly desde: number;
      readonly bytes: number;
      readonly resto: number;
    }
  | { readonly tipo: 'funde-con-la-cima'; readonly desde: number; readonly bytes: number }
  | { readonly tipo: 'crece'; readonly bytes: number; readonly monton: number }
  /** Una cuenta de `malloc_trim` que sale al revés cuando la cima ya está en su mínimo. */
  | { readonly tipo: 'crece-por-error'; readonly bytes: number; readonly monton: number }
  | {
      readonly tipo: 'encoge';
      readonly bytes: number;
      readonly monton: number;
      /** Porque `free` ha visto que la cima pasaba del umbral, o porque se lo ha pedido el programa. */
      readonly porque: 'umbral' | 'peticion';
    }
  | {
      readonly tipo: 'proyecta';
      readonly id: IdDeBloque;
      readonly pedidos: number;
      readonly bytes: number;
      /** Desde qué tamaño se pide una zona aparte en lugar de agrandar el montón. */
      readonly umbral: number;
    }
  | {
      readonly tipo: 'quita-proyeccion';
      readonly id: IdDeBloque;
      readonly bytes: number;
      readonly umbral: number;
      readonly sube: boolean;
    }
  | {
      readonly tipo: 'remapea';
      readonly id: IdDeBloque;
      readonly antes: number;
      readonly bytes: number;
    }
  | {
      readonly tipo: 'en-su-sitio';
      readonly id: IdDeBloque;
      readonly desde: number;
      readonly antes: number;
      readonly bytes: number;
      readonly gracias: 'cabia' | 'cima' | 'hueco';
    }
  | {
      readonly tipo: 'copia';
      readonly id: IdDeBloque;
      readonly bytes: number;
      readonly desde: number;
    }
  | { readonly tipo: 'olvida-paginas'; readonly desde: number; readonly bytes: number }
  | { readonly tipo: 'nada-que-devolver' };

export interface Movimiento<Estado> {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

export interface Peticion {
  readonly id: IdDeBloque;
  readonly bytes: number;
  /** Qué clase de objeto es, para el asignador que tiene una caché de cada clase. */
  readonly objeto?: string;
}

/** Una manera de repartir el terreno. */
export interface Asignador<Estado> {
  readonly pedir: (estado: Estado, peticion: Peticion) => readonly Movimiento<Estado>[];
  readonly liberar: (estado: Estado, id: IdDeBloque) => readonly Movimiento<Estado>[];
  /** El terreno entero, de principio a fin. */
  readonly trozos: (estado: Estado) => readonly Trozo[];
  /** La petición más grande que atendería ahora mismo. */
  readonly mayorPeticion: (estado: Estado) => number;
  /** A qué múltiplo empiezan los datos de todos los bloques que entrega. */
  readonly alineacion: (estado: Estado) => number;
}

export const redondear = (valor: number, multiplo: number): number => Math.ceil(valor / multiplo) * multiplo;

/** Dónde se han ido los bytes. Los cuatro primeros suman el terreno. */
export interface Medidas {
  /** Lo que pidió el programa y sigue usando. */
  readonly datos: number;
  /** Lo que hay de más dentro de los bloques: cabeceras y redondeos. */
  readonly dentro: number;
  /** Lo que se puede volver a entregar. */
  readonly libres: number;
  /** Lo que no es de ningún bloque ni se puede entregar. */
  readonly perdidos: number;
  readonly mayor: number;
}

export function medir(trozos: readonly Trozo[], mayor: number): Medidas {
  const suma = (de: (trozo: Trozo) => number): number =>
    trozos.reduce((total, trozo) => total + de(trozo), 0);
  return {
    datos: suma((trozo) => (trozo.clase === 'bloque' ? trozo.pedidos : 0)),
    dentro: suma((trozo) => (trozo.clase === 'bloque' ? trozo.bytes - trozo.pedidos : 0)),
    libres: suma((trozo) => (trozo.clase === 'hueco' ? trozo.bytes : 0)),
    perdidos: suma((trozo) => (trozo.clase === 'muerto' || trozo.clase === 'gestion' ? trozo.bytes : 0)),
    mayor,
  };
}

/** Los trozos cubren el terreno del principio al final, sin saltos y sin pisarse. */
export const cubren = (trozos: readonly Trozo[], terreno: number): boolean => {
  let hasta = 0;
  for (const { desde, bytes } of trozos) {
    if (desde !== hasta || bytes <= 0) return false;
    hasta = desde + bytes;
  }
  return hasta === terreno;
};
