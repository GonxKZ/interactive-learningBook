/** Los datos de la mesa `fuera-de-orden`: un núcleo que renombra, espera por datos, adelanta y retira en orden. */
import type { ConfiguracionDeCache, EstadoDeCache } from '../comun/cache.ts';
import type { ErrorDeEnsamblado, Programa } from '../comun/riscv/ensamblador.ts';
import type { Clase, Registro } from '../comun/riscv/instrucciones.ts';
import type { EstadoDeMaquina, Parada, ValorInicial } from '../comun/riscv/maquina.ts';
import type { Memoria } from '../comun/riscv/memoria.ts';
import type { Efecto } from '../comun/riscv/semantica.ts';

/** Lo que hay por separado para los registros enteros y los de coma flotante. */
export interface PorBanco<Dato> {
  readonly x: Dato;
  readonly f: Dato;
}

export interface Puerto {
  readonly nombre: string;
  readonly clases: readonly Clase[];
}

export const PREVISIONES = ['acierta-siempre', 'no-se-toma', 'hacia-atras', 'dos-bits'] as const;
export type Prevision = (typeof PREVISIONES)[number];

export interface ConfiguracionDeNucleo {
  readonly programa: string;
  readonly datos?: readonly number[];
  readonly registros?: readonly ValorInicial[];
  readonly bytesDeDatos?: number;
  /** Instrucciones que se renombran por ciclo. */
  readonly anchura: number;
  /** Instrucciones que se buscan por ciclo; si no se dice, tantas como se renombran. */
  readonly busca?: number;
  /** Instrucciones que se retiran por ciclo. */
  readonly retiro: number;
  /** Ciclos de más entre buscar una instrucción y renombrarla: lo largo que es el principio del núcleo. */
  readonly demora: number;
  /** Sitio en el búfer de reordenación. */
  readonly bufer: number;
  /** Instrucciones que pueden esperar a la vez sus datos: las de coma flotante tienen su propio sitio. */
  readonly estaciones: PorBanco<number>;
  readonly cargas: number;
  readonly almacenamientos: number;
  /** Registros físicos de cada banco. Hacen falta más de 32. */
  readonly fisicos: PorBanco<number>;
  readonly puertos: readonly Puerto[];
  /** Ciclos que tarda el resultado. En una carga, los que tarda si el dato está en el primer nivel. */
  readonly latencias: Readonly<Record<Clase, number>>;
  /** Ciclos que pasan hasta que la misma unidad admite otra operación de esa clase; si no se dice, uno. */
  readonly ocupa?: Readonly<Partial<Record<Clase, number>>>;
  /** Una instrucción solo empieza si han empezado todas las anteriores. */
  readonly enOrden: boolean;
  /** Si es falso, un registro no admite un valor nuevo mientras alguien use el viejo. */
  readonly renombrado: boolean;
  readonly prevision: Prevision;
  /** `null`: todas las cargas aciertan en el primer nivel. */
  readonly cache: ConfiguracionDeCache | null;
  /** Lo que tarda una carga cuyo dato está en cada nivel, y al final, en la memoria. */
  readonly esperas: readonly number[];
  /** Ciclos de más que tarda una carga que va a un registro de coma flotante. */
  readonly extraDeFlotante?: number;
  /** Cada paso avanza hasta el siguiente ciclo en el que ocurre algo. */
  readonly saltarEsperas?: boolean;
}

export type Fase = 'buscada' | 'esperando' | 'ejecutando' | 'terminada';

export interface Fuente {
  readonly registro: Registro;
  readonly fisico: number;
}

export interface Destino {
  readonly registro: Registro;
  readonly fisico: number;
  /** El físico que tenía antes ese nombre. Se libera al retirar la instrucción o se recupera al tirarla. */
  readonly anterior: number;
}

/** De dónde ha salido el dato de una carga: de un nivel de la caché, de la memoria o de un almacenamiento. */
export interface Traida {
  readonly desde: number | 'memoria' | 'cola';
  /** El almacenamiento que lo ha entregado, si viene de la cola. */
  readonly almacenamiento: number | null;
  /** La línea que ha pedido, si hay caché. */
  readonly linea: number | null;
  /** Si otra carga ya había pedido esa línea y solo hay que esperar a que llegue. */
  readonly enCamino: boolean;
}

/** Lo que se sabe de una instrucción desde que entra hasta que sale, con el ciclo de cada cosa. */
interface Paso {
  /** Orden en que entró: el del programa por el camino previsto. */
  readonly id: number;
  readonly indice: number;
  readonly pc: number;
  readonly texto: string;
  readonly buscada: number;
  readonly renombrada: number | null;
  /** El primer ciclo en el que se ejecuta. */
  readonly empieza: number | null;
  /** El último. Su resultado se puede usar en el siguiente. */
  readonly acaba: number | null;
}

/** Una instrucción que sigue dentro del núcleo. */
export interface EnVuelo extends Paso {
  readonly clase: Clase;
  readonly fase: Fase;
  /** Adónde se siguió buscando después de ella. `null` si hubo que esperar a saberlo. */
  readonly prevista: number | null;
  readonly fuentes: readonly [Fuente | null, Fuente | null];
  readonly destino: Destino | null;
  readonly puerto: number | null;
  readonly efecto: Efecto | null;
  readonly resultado: number | null;
  readonly traida: Traida | null;
  readonly parada: Parada | null;
}

export interface Fisico {
  readonly valor: number;
  readonly listo: boolean;
}

/** Una instrucción que ya ha salido. */
export interface Salida extends Paso {
  /** El ciclo en que salió. */
  readonly sale: number;
  readonly como: 'retirada' | 'detenida' | 'tirada-por-salto' | 'tirada-por-fallo';
}

/** Por qué no se ha podido renombrar la siguiente instrucción. */
export const ATASCOS = [
  'bufer',
  'estaciones',
  'cargas',
  'almacenamientos',
  'fisicos',
  'nombre-ocupado',
] as const;
export type Atasco = (typeof ATASCOS)[number];

export interface Tapon {
  readonly causa: Atasco;
  /** La instrucción que no puede entrar. */
  readonly id: number;
  /** Lo que cabe en lo que está lleno, y de qué banco es, si hay uno para cada uno. */
  readonly tope: number;
  readonly banco: Registro['banco'];
}

export interface Cuentas {
  readonly retiradas: number;
  readonly tiradas: number;
  /** Saltos cuya previsión ha fallado. */
  readonly fallos: number;
  /** Veces que una instrucción ha empezado antes que otra más vieja. */
  readonly adelantos: number;
  readonly reenvios: number;
  /** Cargas que han tenido que salir del primer nivel. */
  readonly fallosDeCache: number;
  /** El mayor número de instrucciones que ha habido a la vez en el búfer de reordenación. */
  readonly masEnVuelo: number;
  readonly atascos: Readonly<Record<Atasco, number>>;
}

/** Una unidad que trabaja en una operación y no admite otra igual hasta que pase el ciclo `hasta`. */
export interface Ocupada {
  readonly puerto: number;
  readonly clase: Clase;
  readonly desde: number;
  readonly hasta: number;
}

/** Los contadores de dos bits de cada salto: dirección y valor. */
export type Costumbres = readonly { readonly pc: number; readonly contador: number }[];

export interface EstadoDeNucleo {
  readonly configuracion: ConfiguracionDeNucleo;
  readonly programa: Programa;
  readonly errores: readonly ErrorDeEnsamblado[];
  /** La máquina que va por delante diciendo adónde saltará cada salto, si se prevén siempre bien. */
  readonly guia: EstadoDeMaquina | null;
  readonly ciclo: number;
  /** Lo que toca buscar; `null` si hay que esperar a un salto. */
  readonly pc: number | null;
  readonly entradas: number;
  /** Todas las que hay dentro, de la más vieja a la más joven. */
  readonly enVuelo: readonly EnVuelo[];
  readonly fisicos: PorBanco<readonly Fisico[]>;
  readonly mapa: PorBanco<readonly number[]>;
  /** El mapa que dejan las instrucciones retiradas: los registros que vería un programa. */
  readonly mapaRetirado: PorBanco<readonly number[]>;
  readonly libres: PorBanco<readonly number[]>;
  /** Lo que ha empezado en este ciclo por cada puerto y las unidades que aún no admiten otra operación. */
  readonly ocupadas: readonly Ocupada[];
  readonly memoria: Memoria;
  readonly cache: EstadoDeCache | null;
  /** Líneas que vienen de camino y el ciclo en que llegan. */
  readonly pedidas: readonly { readonly linea: number; readonly llega: number }[];
  /** Líneas que ha traído alguna instrucción que luego se ha tirado. */
  readonly huellas: readonly number[];
  readonly costumbres: Costumbres;
  /** Lo que impide renombrar la siguiente instrucción, y cuál es. */
  readonly atasco: Tapon | null;
  readonly parada: Parada | null;
  readonly cuentas: Cuentas;
  /** Las últimas que han salido, en el orden en que salieron. */
  readonly salidas: readonly Salida[];
  /** Los registros que nombra el programa y las palabras de la memoria que se enseñan. */
  readonly registros: readonly Registro[];
  readonly palabras: readonly number[];
}

export type AccionDeNucleo =
  | { readonly tipo: 'ciclo' }
  | { readonly tipo: 'hasta-que-pase-algo' }
  | { readonly tipo: 'retirar-una' }
  | { readonly tipo: 'ejecutar-todo' };

interface ConPiezas {
  readonly piezas: readonly string[];
}

/** Lo que se cuenta de una instrucción. */
export interface Nombrada {
  readonly id: number;
  readonly texto: string;
}

export type SucesoDeNucleo = ConPiezas &
  (
    | {
        readonly tipo: 'ciclo';
        readonly ciclo: number;
        /** Los ciclos que han pasado antes sin que ocurriera nada. */
        readonly esperados: number;
        readonly entran: readonly Nombrada[];
        readonly enVuelo: number;
      }
    | {
        readonly tipo: 'retirada';
        readonly quienes: readonly Nombrada[];
      }
    | {
        readonly tipo: 'escritura';
        readonly quien: Nombrada;
        readonly direccion: number;
        readonly valor: number;
      }
    | {
        readonly tipo: 'termina';
        readonly quien: Nombrada;
        readonly destino: Destino | null;
        readonly valor: number | null;
        /** Ha hecho algo que no se puede hacer, y se sabrá cuando le toque retirarse. */
        readonly falla: boolean;
        /** Las que esperaban ese valor y ya lo tienen todo. */
        readonly despierta: readonly Nombrada[];
        /** La más vieja que aún no ha terminado y no la deja retirarse. */
        readonly detras: Nombrada | null;
      }
    | { readonly tipo: 'terminan'; readonly cuantas: number; readonly despiertan: number }
    | {
        readonly tipo: 'prevision';
        readonly quien: Nombrada;
        readonly toma: boolean;
        readonly destino: number;
        /** Si no se había apostado por nada y la búsqueda estaba parada esperándolo. */
        readonly esperaba: boolean;
        readonly tiradas: number;
        /** Registros cuyo nombre vuelve al físico de antes. */
        readonly recuperados: readonly Destino[];
        readonly huellas: number;
      }
    | {
        readonly tipo: 'empieza';
        readonly quien: Nombrada;
        readonly puerto: string;
        /** Las más viejas que siguen esperando. */
        readonly adelanta: readonly Nombrada[];
      }
    | { readonly tipo: 'empiezan'; readonly quienes: readonly Nombrada[]; readonly adelantan: number }
    | {
        readonly tipo: 'carga';
        readonly quien: Nombrada;
        readonly direccion: number;
        readonly traida: Traida;
        /** Cómo se llama el sitio del que viene. */
        readonly sitio: string;
        readonly ciclos: number;
        readonly del: Nombrada | null;
      }
    | {
        readonly tipo: 'renombra';
        readonly quien: Nombrada;
        readonly fuentes: readonly Fuente[];
        readonly destino: Destino | null;
      }
    | { readonly tipo: 'renombran'; readonly cuantas: number }
    | {
        readonly tipo: 'atasco';
        readonly tapon: Tapon;
        readonly quien: Nombrada;
        readonly cabeza: Nombrada | null;
      }
    | { readonly tipo: 'parada'; readonly parada: Parada; readonly ciclo: number; readonly tiradas: number }
    | {
        readonly tipo: 'lote';
        readonly ciclos: number;
        readonly ciclo: number;
        readonly retiradas: number;
        readonly parada: Parada | null;
      }
    | { readonly tipo: 'ya-termino'; readonly ciclo: number }
    | { readonly tipo: 'con-errores'; readonly linea: number; readonly mensaje: string }
  );
