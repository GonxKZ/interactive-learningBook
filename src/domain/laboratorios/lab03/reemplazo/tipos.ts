/**
 * Los datos de la mesa de reemplazo de páginas: configuración, estado, acciones y sucesos.
 *
 * La memoria tiene unos pocos marcos de página y los procesos piden páginas una detrás de otra. Si la
 * página está en un marco, es un acierto; si no, un fallo de página: hay que traerla y, si no queda
 * ningún marco libre, echar antes a otra. Qué página sale lo decide la política de reemplazo.
 */
import type { Azar } from '#dominio/azar/azar.ts';

export const POLITICAS = [
  'fifo',
  'lru',
  'optima',
  'azar',
  'reloj',
  'reloj-y-escritura',
  'conjunto-de-trabajo',
] as const;
export type Politica = (typeof POLITICAS)[number];

/** Si cada paso es una parte de la petición (pedir, elegir qué sale, traer) o la petición entera. */
export type Detalle = 'pasos' | 'peticiones';

/**
 * De dónde sale una página la primera vez que se pide: del disco, como el código de un programa, o
 * llena de ceros, como la memoria recién pedida, que todavía no tiene nada que leer.
 */
export type PrimeraVez = 'disco' | 'ceros';

export const MARCOS_MAXIMOS = 16;
export const PAGINA_MAXIMA = 99;
/** Peticiones de cada proceso que se recuerdan para medir su conjunto de trabajo. */
export const VENTANA_MAXIMA = 20;

export interface Peticion {
  readonly pagina: number;
  readonly escritura?: boolean;
}

export interface Programa {
  /** Nombre corto, una letra mayúscula: «A». */
  readonly proceso: string;
  readonly peticiones: readonly Peticion[];
}

export interface ConfiguracionDeReemplazo {
  readonly politica: Politica;
  readonly marcos: number;
  readonly programas: readonly Programa[];
  /** Peticiones seguidas que hace cada proceso antes de ceder el turno al siguiente. */
  readonly turno: number;
  /** Procesos que pueden pedir páginas a la vez; los demás esperan a que uno termine. */
  readonly admitidos: number;
  readonly detalle: Detalle;
  /** Si una página sucia se escribe en el disco antes de salir. Quitarlo enseña por qué hace falta. */
  readonly escribirSucias: boolean;
  readonly primeraVez: PrimeraVez;
  /** Peticiones de cada proceso en las que se mide su conjunto de trabajo: la τ de Denning. */
  readonly ventana: number;
  /** Lo que cuesta un acceso a memoria y una lectura o escritura de una página en el disco. */
  readonly nsMemoria: number;
  readonly nsDisco: number;
  /** Semilla de la política al azar. */
  readonly semilla: number;
  /** Si el lector puede pedir páginas por su cuenta. */
  readonly sePide: boolean;
}

/** Una página concreta: la número `pagina` del espacio de direcciones de `proceso`. */
export interface Pagina {
  readonly proceso: string;
  readonly pagina: number;
}

export interface Marco extends Pagina {
  /** Bit de uso: lo enciende cada acceso y solo lo apaga el sistema operativo. */
  readonly uso: boolean;
  /** Bit de modificada: lo enciende cada escritura. Una página sucia no puede salir sin escribirse. */
  readonly sucia: boolean;
  /** Escrituras que contiene. Si no coinciden con las que se han hecho, alguna se ha perdido. */
  readonly version: number;
  /** Petición en la que llegó y última en que se usó, contadas entre todos los procesos. */
  readonly cargadaEn: number;
  readonly usadaEn: number;
  /** Última petición de su proceso que la usó, contada solo entre las de ese proceso. */
  readonly usadaEnSuTiempo: number;
}

export interface Proceso {
  readonly nombre: string;
  /** Peticiones de su programa que ya ha hecho. */
  readonly hechas: number;
  readonly suspendido: boolean;
  /** Peticiones suyas atendidas o en curso: su reloj propio, que no corre mientras otros piden. */
  readonly tiempo: number;
  /** Páginas de sus últimas peticiones, la más reciente al final. */
  readonly recientes: readonly number[];
}

export interface PeticionEnCurso extends Pagina {
  readonly escritura: boolean;
  /** Qué petición de su programa es, contando desde 1; `null` si la ha pedido el lector. */
  readonly orden: number | null;
}

export interface Expulsada extends Pagina {
  readonly marco: number;
  readonly sucia: boolean;
}

export type Origen = 'memoria' | 'disco' | 'ceros';

export interface Atendida extends PeticionEnCurso {
  readonly resultado: 'acierto' | 'fallo';
  /** De dónde salió la página: ya estaba en memoria, llegó del disco o se llenó de ceros. */
  readonly origen: Origen;
  readonly expulsada: Expulsada | null;
  readonly instante: number;
}

/** El tiempo que una página pasa en un marco, contado en peticiones entre todos los procesos. */
export interface Estancia extends Pagina {
  readonly marco: number;
  /** La petición con la que llegó. */
  readonly desde: number;
  /** La petición con la que salió. `null` si sigue dentro. */
  readonly hasta: number | null;
}

interface FalloComun {
  readonly peticion: PeticionEnCurso;
  readonly instante: number;
  /** Por dónde va la búsqueda de la manecilla: qué vuelta da y cuántos marcos lleva mirados en ella. */
  readonly vuelta: number;
  readonly examinados: number;
  readonly expulsada: Expulsada | null;
}

/** Un fallo a medio atender: primero se elige qué página sale y después se trae la pedida a su marco. */
export type FalloEnCurso =
  | (FalloComun & { readonly fase: 'elegir'; readonly marco: null })
  | (FalloComun & { readonly fase: 'cargar'; readonly marco: number });

export type FalloPorElegir = Extract<FalloEnCurso, { readonly fase: 'elegir' }>;

export interface Cuentas {
  readonly aciertos: number;
  readonly fallos: number;
  readonly lecturasDeDisco: number;
  readonly paginasACero: number;
  readonly escriturasEnDisco: number;
  readonly escriturasPerdidas: number;
  readonly ns: number;
  /** Tiempo de los accesos a memoria, el único que hace avanzar a los programas. */
  readonly nsUtiles: number;
  /** Suma de los marcos ocupados tras cada petición: dividida entre ellas, la ocupación media. */
  readonly ocupacion: number;
}

export interface EstadoDeReemplazo {
  readonly configuracion: ConfiguracionDeReemplazo;
  readonly marcos: readonly (Marco | null)[];
  readonly procesos: readonly Proceso[];
  readonly turno: { readonly indice: number; readonly seguidas: number };
  readonly manecilla: number;
  readonly ventana: number;
  readonly azar: Azar;
  /** Versión que guarda el disco de cada página que tiene copia en él, por la clave «A/3». */
  readonly disco: Readonly<Record<string, number>>;
  /** Escrituras hechas en cada página, por la misma clave. */
  readonly escrituras: Readonly<Record<string, number>>;
  readonly enCurso: FalloEnCurso | null;
  readonly atendidas: readonly Atendida[];
  /** Por orden de llegada. */
  readonly estancias: readonly Estancia[];
  /** Peticiones empezadas, entre todos los procesos. */
  readonly instante: number;
  readonly cuentas: Cuentas;
}

export type AccionDeReemplazo =
  | { readonly tipo: 'siguiente-peticion' }
  | { readonly tipo: 'elegir' }
  | { readonly tipo: 'cargar' }
  | { readonly tipo: 'peticion-entera' }
  | {
      readonly tipo: 'pedir';
      readonly proceso: string;
      readonly pagina: number;
      readonly escritura: boolean;
    }
  | { readonly tipo: 'suspender'; readonly proceso: string }
  | { readonly tipo: 'reanudar'; readonly proceso: string }
  | { readonly tipo: 'cambiar-ventana'; readonly ventana: number };

/** Una página tal como se nombra al contarlo: con su proceso solo si hay más de uno. */
export interface PaginaNombrada extends Pagina {
  readonly conProceso: boolean;
}

export type MotivoDeVictima =
  | 'entro-antes'
  | 'lleva-mas-sin-usarse'
  | 'tarda-mas-en-volver'
  | 'no-vuelve'
  | 'espera-a-reanudarse'
  | 'al-azar'
  | 'bit-de-uso-apagado'
  | 'sin-uso-y-limpia'
  | 'sin-uso-y-sucia';

export type MotivoDeNoProcede =
  | 'nadie-tiene-nada-que-pedir'
  | 'hay-un-fallo-en-curso'
  | 'no-hay-ningun-fallo-en-curso'
  | 'falta-elegir-que-pagina-sale'
  | 'ya-hay-marco-para-la-pagina'
  | 'no-existe-el-proceso'
  | 'el-proceso-esta-suspendido'
  | 'el-proceso-ya-esta-suspendido'
  | 'el-proceso-no-esta-suspendido'
  | 'pagina-fuera-de-rango'
  | 'ventana-fuera-de-rango'
  | 'ya-es-esa-ventana';

export type SucesoDeReemplazo =
  | {
      readonly tipo: 'acierto';
      readonly pagina: PaginaNombrada;
      readonly orden: number | null;
      readonly marco: number;
      readonly escritura: boolean;
    }
  | {
      readonly tipo: 'fallo';
      readonly pagina: PaginaNombrada;
      readonly orden: number | null;
      readonly libre: number | null;
    }
  | { readonly tipo: 'segunda-oportunidad'; readonly pagina: PaginaNombrada; readonly marco: number }
  | {
      readonly tipo: 'pasa-de-largo';
      readonly pagina: PaginaNombrada;
      readonly marco: number;
      readonly uso: boolean;
      readonly sucia: boolean;
      /** Si al acabar la acción la manecilla está en otro sitio: atendiendo una petición entera puede dar la vuelta. */
      readonly avanza: boolean;
    }
  | {
      readonly tipo: 'victima';
      readonly pagina: PaginaNombrada;
      readonly marco: number;
      readonly motivo: MotivoDeVictima;
      /** Peticiones que faltan para que se vuelva a pedir, si la política lo sabe. */
      readonly vuelveEn: number | null;
    }
  | { readonly tipo: 'escrita-en-disco'; readonly pagina: PaginaNombrada; readonly marco: number }
  | {
      readonly tipo: 'descartada';
      readonly pagina: PaginaNombrada;
      readonly marco: number;
      /** Qué se pierde al no escribirla: nada si está limpia, lo escrito si está sucia. */
      readonly como: 'con-copia-en-disco' | 'sin-nada-escrito' | 'perdiendo-lo-escrito';
    }
  | {
      readonly tipo: 'cargada';
      readonly pagina: PaginaNombrada;
      readonly orden: number | null;
      readonly marco: number;
      readonly desde: 'disco' | 'ceros';
      readonly escritura: boolean;
    }
  | {
      readonly tipo: 'liberada';
      readonly pagina: PaginaNombrada;
      readonly marco: number;
      readonly ventana: number;
    }
  | { readonly tipo: 'suspendido'; readonly proceso: string }
  | { readonly tipo: 'reanudado'; readonly proceso: string }
  | { readonly tipo: 'ventana'; readonly ventana: number }
  | { readonly tipo: 'no-procede'; readonly motivo: MotivoDeNoProcede; readonly proceso?: string };

/** Lo que hace falta para configurar una escena; lo demás toma valores por omisión. */
export interface OpcionesDeReemplazo {
  readonly politica: Politica;
  readonly marcos: number;
  /** Las peticiones de un único proceso, «A». */
  readonly peticiones?: readonly Peticion[];
  readonly programas?: readonly Programa[];
  readonly turno?: number;
  readonly admitidos?: number;
  readonly detalle?: Detalle;
  readonly escribirSucias?: boolean;
  readonly primeraVez?: PrimeraVez;
  readonly ventana?: number;
  readonly nsMemoria?: number;
  readonly nsDisco?: number;
  readonly semilla?: number;
  readonly sePide?: boolean;
}

/**
 * Lo que cuestan un acceso a memoria y uno al disco en el ejemplo de OSTEP, cap. 22, §22.1: unos 100
 * nanosegundos y unos 10 milisegundos. Son cifras de ejemplo, no medidas de una máquina.
 */
export const NS_MEMORIA = 100;
export const NS_DISCO = 10_000_000;

export function configurar({
  peticiones = [],
  programas = [{ proceso: 'A', peticiones }],
  turno = 1,
  admitidos = programas.length,
  detalle = 'pasos',
  escribirSucias = true,
  primeraVez = 'disco',
  ventana = 4,
  nsMemoria = NS_MEMORIA,
  nsDisco = NS_DISCO,
  semilla = 1,
  sePide = false,
  ...resto
}: OpcionesDeReemplazo): ConfiguracionDeReemplazo {
  return {
    ...resto,
    programas,
    turno,
    admitidos,
    detalle,
    escribirSucias,
    primeraVez,
    ventana,
    nsMemoria,
    nsDisco,
    semilla,
    sePide,
  };
}
