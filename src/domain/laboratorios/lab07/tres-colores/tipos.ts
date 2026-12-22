/**
 * Tipos de la mesa «tres colores»: un montón de celdas, unos objetos con punteros, las raíces del
 * programa y un recolector que trabaja paso a paso, a veces a la vez que el programa.
 *
 * Todo es un dato plano. Los punteros guardan direcciones (números de celda) y no nombres, porque un
 * recolector que mueve objetos tiene que corregirlos uno a uno, y eso es justo lo que se quiere ver.
 * Los nombres (`a`, `b`…) solo sirven para que el lector y el programa sepan de qué objeto se habla.
 */

/** Qué hace el recolector con lo que sigue vivo una vez lo ha encontrado. */
export type Algoritmo = 'marcar-y-barrer' | 'marcar-y-compactar' | 'copiar' | 'generacional';

/**
 * Qué hace el programa, además de escribir, cuando guarda un puntero mientras el recolector marca.
 * La de inserción es la de Dijkstra y otros (EWD520): pinta de gris el objeto al que apunta el puntero
 * nuevo. La de borrado es la de Yuasa: pinta de gris el objeto al que apuntaba el puntero que se pisa,
 * y así se conserva todo lo que era alcanzable al empezar (instantánea al inicio).
 */
export type Barrera = 'ninguna' | 'insercion' | 'borrado';

/** Si el programa sigue ejecutándose mientras el recolector marca o espera parado a que acabe. */
export type Modo = 'parado' | 'concurrente';

export type Color = 'blanco' | 'gris' | 'negro';

/** Dónde vive una raíz: una variable local en la pila, una variable global o un registro del procesador. */
export type TipoDeRaiz = 'pila' | 'estatica' | 'registro';

/** Las generaciones de un montón generacional, en celdas. */
export interface Generaciones {
  /** Donde nacen los objetos. */
  readonly eden: number;
  /** Tamaño de cada uno de los dos espacios de supervivientes. */
  readonly superviviente: number;
  /** Recolecciones jóvenes que tiene que sobrevivir un objeto para pasar a la generación vieja. */
  readonly umbral: number;
  /** Celdas de la generación vieja que cubre cada tarjeta. */
  readonly tarjeta: number;
  /** Si una escritura en un objeto viejo marca su tarjeta (el marcado de tarjetas de Wilson). */
  readonly barreraDeTarjetas: boolean;
}

export interface ObjetoInicial {
  readonly id: string;
  /** Celdas que ocupa: una de cabecera, una por campo y el resto de datos sin punteros. */
  readonly tamano: number;
  /** A qué objeto apunta cada campo (`izq` y `der`), por su nombre. */
  readonly campos: readonly (string | null)[];
  /** En un montón generacional, si empieza en la generación vieja. */
  readonly vieja?: boolean;
}

export interface RaizInicial {
  readonly nombre: string;
  readonly tipo: TipoDeRaiz;
  readonly objeto: string | null;
}

/**
 * Lo que hace el programa. Nombra los objetos por su nombre, como el mutador de EWD520: un programa de
 * verdad los tendría en registros. Solo puede nombrar los que alcanza desde sus raíces.
 */
export type Instruccion =
  /** `x = nuevo(4)`: reserva un objeto y guarda su dirección en la raíz. */
  | {
      readonly tipo: 'crear';
      readonly raiz: string;
      readonly tamano: number;
      readonly campos: number;
      /** Nombre del objeto nuevo; si falta, el primero libre. */
      readonly id?: string;
    }
  /** `a.izq = c` o `a.izq = null`. El campo 0 es `izq` y el 1, `der`. */
  | {
      readonly tipo: 'enlazar';
      readonly objeto: string;
      readonly campo: number;
      readonly hacia: string | null;
    }
  /** `x = c` o `x = null`. */
  | { readonly tipo: 'apuntar'; readonly raiz: string; readonly hacia: string | null }
  /** El programa lee el objeto. */
  | { readonly tipo: 'usar'; readonly objeto: string }
  /** El programa pide una recolección, como `System.gc()`. */
  | { readonly tipo: 'recolectar' };

export type Quien = 'programa' | 'recolector';

export interface Configuracion {
  readonly celdas: number;
  readonly algoritmo: Algoritmo;
  readonly modo: Modo;
  readonly barrera: Barrera;
  /** Solo con el algoritmo generacional. */
  readonly generaciones?: Generaciones;
  readonly objetos: readonly ObjetoInicial[];
  readonly raices: readonly RaizInicial[];
  readonly programa: readonly Instruccion[];
  /**
   * Quién avanza cada vez que pueden avanzar los dos: la intercalación que sigue el piloto automático.
   * Cuando se acaba, el recolector termina lo que tenga empezado y el programa sigue.
   */
  readonly turnos?: readonly Quien[];
}

/** Lo que hay que recordar de la configuración con la máquina en marcha: todo menos cómo estaba el montón. */
export type Ajustes = Omit<Configuracion, 'objetos' | 'raices'>;

export interface Objeto {
  readonly id: string;
  /** Celda de la cabecera. */
  readonly dir: number;
  readonly tamano: number;
  /** Direcciones a las que apunta cada campo; los campos están en las celdas `dir + 1` en adelante. */
  readonly campos: readonly (number | null)[];
  readonly color: Color;
  /** Recolecciones jóvenes que ha sobrevivido. */
  readonly edad: number;
  /** Al compactar, la celda a la que irá; `null` fuera de la compactación. */
  readonly destino: number | null;
}

/** Lo que deja en su sitio un objeto copiado: la dirección de su copia (el puntero de reenvío). */
export interface Reenvio {
  readonly id: string;
  readonly dir: number;
  readonly tamano: number;
  readonly hacia: number;
}

export interface Raiz {
  readonly nombre: string;
  readonly tipo: TipoDeRaiz;
  readonly dir: number | null;
}

/** Un objeto que ya no está en el montón. */
export interface Liberado {
  readonly id: string;
  readonly dir: number;
  readonly tamano: number;
  /** Número del ciclo que lo liberó, contando desde 1. */
  readonly ciclo: number;
  /** Si al liberarlo todavía se podía llegar a él desde las raíces: el error que nunca debe ocurrir. */
  readonly enUso: boolean;
}

export type Fase =
  | 'reposo'
  /** Escanea los grises uno a uno; con el modo concurrente, el programa sigue a la vez. */
  | 'marcado'
  /** Termina de marcar con el programa parado, después de repasar las raíces. */
  | 'remate'
  | 'barrido'
  | 'compactar-destinos'
  | 'compactar-raices'
  | 'compactar-punteros'
  | 'compactar-mover'
  | 'copiar-raices'
  | 'copiar-escaneo'
  | 'joven-raices'
  | 'joven-tarjetas'
  | 'joven-escaneo';

export interface Recolector {
  readonly fase: Fase;
  /** Objetos grises por escanear, en el orden en que se escanearán. */
  readonly grises: readonly string[];
  /**
   * Objetos que el marcado no ha encontrado y a los que el programa todavía llega. El recolector no lo
   * sabe; lo sabe el laboratorio, y por eso puede señalar el error en cuanto ocurre.
   */
  readonly escondidos: readonly string[];
  /** Por dónde va: la siguiente raíz, la siguiente celda o la siguiente tarjeta. */
  readonly cursor: number;
  /** Puntero de escaneo de Cheney: lo que hay antes ya está escaneado. */
  readonly escaneo: number;
  /** Puntero libre: dónde irá la siguiente copia o el siguiente objeto compactado. */
  readonly libre: number;
  /** Recolecciones terminadas. */
  readonly ciclos: number;
  /** Alguien ha pedido una recolección y todavía no ha empezado. */
  readonly pedida: boolean;
}

/** Por qué no avanza el programa. */
export type Espera =
  /** Le falta memoria y hay un ciclo en marcha: espera a que acabe. */
  | 'fin-del-ciclo'
  /** Le falta memoria y ha pedido una recolección: si después sigue sin caber, se queda sin memoria. */
  | 'recoleccion-pedida';

/** Por qué no puede hacerse lo que se pide. */
export type Motivo =
  | { readonly tipo: 'programa-terminado' }
  | { readonly tipo: 'programa-detenido' }
  | { readonly tipo: 'programa-parado' }
  | { readonly tipo: 'programa-esperando' }
  /** Nadie le ha pedido nada y no puede empezar por su cuenta. */
  | { readonly tipo: 'recolector-quieto' }
  | { readonly tipo: 'en-plena-recoleccion' }
  | { readonly tipo: 'sin-cambios' }
  | { readonly tipo: 'sin-generaciones' }
  /** Copiar y recolectar por generaciones paran siempre el programa en esta mesa. */
  | { readonly tipo: 'solo-al-marcar'; readonly algoritmo: Algoritmo }
  | { readonly tipo: 'nombre-desconocido'; readonly nombre: string }
  | { readonly tipo: 'inalcanzable'; readonly objeto: string }
  | { readonly tipo: 'raiz-desconocida'; readonly raiz: string }
  | { readonly tipo: 'campo-inexistente'; readonly objeto: string; readonly campo: number }
  | { readonly tipo: 'tamano-imposible'; readonly tamano: number; readonly campos: number }
  | { readonly tipo: 'nombre-ocupado'; readonly nombre: string }
  | { readonly tipo: 'nombre-raro'; readonly nombre: string };

/** Por qué se ha detenido el programa para siempre. */
export type Fallo =
  | { readonly tipo: 'sin-memoria'; readonly tamano: number }
  | { readonly tipo: 'memoria-liberada'; readonly objeto: string }
  | { readonly tipo: 'imposible'; readonly instruccion: number; readonly motivo: Motivo };

export interface Programa {
  /** Posición de la siguiente instrucción. */
  readonly siguiente: number;
  readonly espera: Espera | null;
  readonly fallo: Fallo | null;
}

/** Un tramo en el que el programa estuvo parado, medido en unidades de trabajo. */
export interface Pausa {
  readonly desde: number;
  readonly hasta: number;
}

export interface Trabajo {
  readonly programa: number;
  readonly recolector: number;
}

export interface Estado {
  /** Las reglas de ahora: el lector puede cambiar la barrera y el modo entre recolección y recolección. */
  readonly ajustes: Ajustes;
  /** Ordenados por dirección. */
  readonly objetos: readonly Objeto[];
  readonly reenvios: readonly Reenvio[];
  readonly raices: readonly Raiz[];
  /** Si cada tarjeta de la generación vieja está sucia. */
  readonly tarjetas: readonly boolean[];
  readonly liberados: readonly Liberado[];
  readonly recolector: Recolector;
  readonly programa: Programa;
  /** Al copiar, si los objetos viven en la mitad baja del montón. */
  readonly enLaMitadBaja: boolean;
  /** En un montón generacional, cuál de los dos espacios de supervivientes guarda a los supervivientes. */
  readonly supervivientes: 0 | 1;
  /** Veces que se ha elegido entre el programa y el recolector cuando podían avanzar los dos. */
  readonly elecciones: number;
  /** Trabajo de cada uno: una unidad por celda leída y otra por celda escrita. Copiar una celda son dos. */
  readonly trabajo: Trabajo;
  readonly pausas: readonly Pausa[];
  /** Momento en que empezó la pausa en curso; `null` si el programa no está parado. */
  readonly pausaDesde: number | null;
  /** El programa ha escrito un puntero mientras se marcaba sin ninguna barrera, en este ciclo o en uno que perdió algo. */
  readonly sinBarrera: boolean;
  /** El programa ha guardado en un objeto viejo un puntero a uno joven sin marcar su tarjeta. */
  readonly sinTarjetas: boolean;
}

export type Accion =
  | { readonly tipo: 'avanzar'; readonly quien: Quien }
  /** Una instrucción que el lector escribe y no está en el programa. */
  | { readonly tipo: 'instruccion'; readonly instruccion: Instruccion }
  /** El recolector termina el ciclo en curso, o hace uno entero, de un golpe. */
  | { readonly tipo: 'completar' }
  | { readonly tipo: 'cambiar-barrera'; readonly barrera: Barrera }
  | { readonly tipo: 'cambiar-modo'; readonly modo: Modo }
  | { readonly tipo: 'cambiar-tarjetas'; readonly activa: boolean }
  | { readonly tipo: 'cambiar-compactacion'; readonly activa: boolean };

export type Suceso =
  | { readonly tipo: 'no-procede'; readonly motivo: Motivo }
  // Programa.
  | {
      readonly tipo: 'reserva';
      readonly objeto: string;
      readonly dir: number;
      readonly tamano: number;
      readonly raiz: string;
      readonly color: Color;
    }
  | {
      readonly tipo: 'sin-sitio';
      readonly tamano: number;
      readonly libres: number;
      readonly mayorHueco: number;
    }
  | {
      readonly tipo: 'pide-recoleccion';
      readonly porFaltaDeSitio: boolean;
      /** Si al acabar se vuelve a intentar sin que nadie haga nada: el programa sí, el lector no. */
      readonly reintenta: boolean;
    }
  | { readonly tipo: 'ya-recolecta' }
  | { readonly tipo: 'espera-al-ciclo' }
  | { readonly tipo: 'sin-memoria'; readonly tamano: number }
  | {
      readonly tipo: 'enlaza';
      readonly objeto: string;
      readonly campo: number;
      readonly hacia: string | null;
      readonly antes: string | null;
    }
  | { readonly tipo: 'apunta'; readonly raiz: string; readonly hacia: string | null }
  | { readonly tipo: 'usa'; readonly objeto: string; readonly dir: number }
  | { readonly tipo: 'usa-liberado'; readonly objeto: string }
  | { readonly tipo: 'instruccion-imposible'; readonly instruccion: Instruccion; readonly motivo: Motivo }
  | { readonly tipo: 'fin-del-programa' }
  | { readonly tipo: 'barrera'; readonly barrera: 'insercion' | 'borrado'; readonly objeto: string }
  | { readonly tipo: 'a-ciegas'; readonly objeto: string; readonly hacia: string }
  /** Ningún gris lleva ya hasta estos objetos, y el programa todavía los alcanza. */
  | { readonly tipo: 'esconde'; readonly objetos: readonly string[] }
  | {
      readonly tipo: 'tarjeta-sucia';
      readonly tarjeta: number;
      readonly objeto: string;
      readonly yaLoEstaba: boolean;
    }
  | { readonly tipo: 'tarjeta-olvidada'; readonly objeto: string; readonly hacia: string }
  // Recolector.
  | {
      readonly tipo: 'empieza';
      readonly ciclo: number;
      readonly algoritmo: Algoritmo;
      readonly concurrente: boolean;
    }
  | { readonly tipo: 'pinta-raices'; readonly pintados: readonly string[] }
  | { readonly tipo: 'escanea'; readonly objeto: string; readonly pintados: readonly string[] }
  | { readonly tipo: 'repasa-raices'; readonly pintados: readonly string[] }
  /** Con la barrera de borrado, el remate solo tiene que mirar la cola. */
  | { readonly tipo: 'remata' }
  | {
      readonly tipo: 'fin-del-marcado';
      readonly blancos: readonly string[];
      readonly enUso: readonly string[];
    }
  | {
      readonly tipo: 'libera';
      readonly objeto: string;
      readonly dir: number;
      readonly tamano: number;
      readonly enUso: boolean;
    }
  | { readonly tipo: 'blanquea'; readonly objeto: string }
  | { readonly tipo: 'destino'; readonly objeto: string; readonly desde: number; readonly hacia: number }
  /** `apuntan` dice si alguna raíz lleva a algún sitio. */
  | { readonly tipo: 'corrige-raices'; readonly raices: readonly string[]; readonly apuntan: boolean }
  | { readonly tipo: 'corrige'; readonly objeto: string; readonly campos: readonly number[] }
  | { readonly tipo: 'mueve'; readonly objeto: string; readonly desde: number; readonly hacia: number }
  | {
      readonly tipo: 'copia';
      readonly objeto: string;
      readonly desde: number;
      readonly hacia: number;
      /** A dónde va: la otra mitad, un superviviente o la generación vieja. */
      readonly destino: 'otra-mitad' | 'superviviente' | 'vieja';
      readonly edad: number;
    }
  | { readonly tipo: 'se-queda'; readonly objeto: string; readonly dir: number }
  | { readonly tipo: 'reenvia'; readonly objeto: string; readonly hacia: number }
  | { readonly tipo: 'raiz-vacia'; readonly raiz: string }
  | { readonly tipo: 'raiz-vieja'; readonly raiz: string; readonly objeto: string }
  | {
      readonly tipo: 'escanea-copia';
      readonly objeto: string;
      readonly escaneo: number;
      readonly libre: number;
    }
  | { readonly tipo: 'tarjeta'; readonly tarjeta: number; readonly sigueSucia: boolean }
  | { readonly tipo: 'sin-garantia'; readonly jovenes: number; readonly libres: number }
  | {
      readonly tipo: 'vacia';
      /** La mitad vieja de una copia, o el edén y un superviviente de una recolección joven. */
      readonly joven: boolean;
      readonly liberados: readonly string[];
      readonly enUso: readonly string[];
      readonly celdas: number;
    }
  | { readonly tipo: 'termina'; readonly ciclo: number; readonly liberados: number; readonly celdas: number }
  // Ajustes.
  | { readonly tipo: 'cambia-barrera'; readonly barrera: Barrera }
  | { readonly tipo: 'cambia-modo'; readonly modo: Modo }
  | { readonly tipo: 'cambia-tarjetas'; readonly activa: boolean }
  | { readonly tipo: 'cambia-compactacion'; readonly activa: boolean };
