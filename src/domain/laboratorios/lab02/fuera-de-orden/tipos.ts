/** Los datos de la mesa `fuera-de-orden`: un núcleo que renombra, espera por datos, adelanta y retira en orden. */
import type { ConfiguracionDeCache, EstadoDeCache } from '../comun/cache.ts';
import type { ErrorDeEnsamblado, Programa } from '../comun/riscv/ensamblador.ts';
import type { Clase, Registro } from '../comun/riscv/instrucciones.ts';
import type { Parada, ValorInicial } from '../comun/riscv/maquina.ts';
import type { Memoria } from '../comun/riscv/memoria.ts';
import type { Efecto } from '../comun/riscv/semantica.ts';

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
  /** Instrucciones que se buscan y se renombran por ciclo. */
  readonly anchura: number;
  /** Instrucciones que se retiran por ciclo. */
  readonly retiro: number;
  /** Ciclos de más entre buscar una instrucción y renombrarla: lo largo que es el principio del núcleo. */
  readonly demora: number;
  /** Sitio en el búfer de reordenación. */
  readonly bufer: number;
  /** Instrucciones que pueden esperar a la vez sus datos. */
  readonly estaciones: number;
  readonly cargas: number;
  readonly almacenamientos: number;
  /** Registros físicos de cada banco. Hacen falta más de 32. */
  readonly fisicos: { readonly x: number; readonly f: number };
  readonly puertos: readonly Puerto[];
  /** Ciclos que tarda el resultado. En una carga, los que tarda si el dato está en el primer nivel. */
  readonly latencias: Readonly<Record<Clase, number>>;
  /** Ciclos que un puerto no puede empezar otra; si no se dice, uno. */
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
}

export interface EnVuelo {
  /** Orden en que entró: el del programa por el camino previsto. */
  readonly id: number;
  readonly indice: number;
  readonly pc: number;
  readonly texto: string;
  readonly clase: Clase;
  readonly fase: Fase;
  /** Adónde se siguió buscando después de ella. `null` si hubo que esperar a saberlo. */
  readonly prevista: number | null;
  readonly fuentes: readonly [Fuente | null, Fuente | null];
  readonly destino: Destino | null;
  readonly puerto: number | null;
  /** El último ciclo en el que se ejecuta. */
  readonly acaba: number | null;
  readonly efecto: Efecto | null;
  readonly resultado: number | null;
  readonly traida: Traida | null;
  readonly parada: Parada | null;
}

export interface Fisico {
  readonly valor: number;
  readonly listo: boolean;
}

export interface PorBanco<Dato> {
  readonly x: Dato;
  readonly f: Dato;
}

/** Los ciclos de una instrucción, para el cuadro. */
export interface Fila {
  readonly id: number;
  readonly indice: number;
  readonly pc: number;
  readonly texto: string;
  readonly buscada: number;
  readonly renombrada: number | null;
  readonly empieza: number | null;
  readonly acaba: number | null;
  readonly termina: number | null;
  /** El ciclo en que se retiró o se tiró. */
  readonly sale: number | null;
  readonly salida: 'dentro' | 'retirada' | 'tirada' | 'detenida';
}

/** Por qué no se ha podido renombrar la siguiente instrucción. */
export const ATASCOS = ['bufer', 'estaciones', 'cargas', 'almacenamientos', 'fisicos', 'nombre-ocupado'] as const;
export type Atasco = (typeof ATASCOS)[number];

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

/** Los contadores de dos bits de cada salto: dirección y valor. */
export type Costumbres = readonly { readonly pc: number; readonly contador: number }[];

export interface EstadoDeNucleo {
  readonly configuracion: ConfiguracionDeNucleo;
  readonly programa: Programa;
  readonly errores: readonly ErrorDeEnsamblado[];
  /** Los destinos de los saltos, en orden, si se prevén siempre bien. */
  readonly camino: readonly number[];
  readonly andado: number;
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
  /** El último ciclo en que cada puerto está ocupado sin poder empezar otra cosa. */
  readonly ocupados: readonly number[];
  readonly memoria: Memoria;
  readonly cache: EstadoDeCache | null;
  /** Líneas que vienen de camino y el ciclo en que llegan. */
  readonly pedidas: readonly { readonly linea: number; readonly llega: number }[];
  /** Líneas que ha traído alguna instrucción que luego se ha tirado. */
  readonly huellas: readonly number[];
  readonly costumbres: Costumbres;
  readonly parada: Parada | null;
  readonly cuentas: Cuentas;
  readonly filas: readonly Fila[];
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
        /** La primera que ya había terminado y sigue esperando su turno. */
        readonly espera: Nombrada | null;
        readonly por: Nombrada | null;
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
        /** Las que esperaban ese valor y ya lo tienen todo. */
        readonly despierta: readonly Nombrada[];
      }
    | {
        readonly tipo: 'prevision';
        readonly quien: Nombrada;
        readonly toma: boolean;
        readonly destino: number;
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
        readonly causa: Atasco;
        readonly quien: Nombrada;
        readonly cabeza: Nombrada | null;
        readonly tope: number;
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
