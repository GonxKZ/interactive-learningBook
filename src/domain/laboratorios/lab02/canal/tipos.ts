/** Los datos de la mesa `canal`: un cauce de cinco etapas que ejecuta RISC-V. */
import type { ErrorDeEnsamblado, Programa } from '../comun/riscv/ensamblador.ts';
import type { Registro } from '../comun/riscv/instrucciones.ts';
import type { Parada, ValorInicial } from '../comun/riscv/maquina.ts';
import type { Memoria } from '../comun/riscv/memoria.ts';
import type { Efecto } from '../comun/riscv/semantica.ts';

export const ETAPAS = ['if', 'id', 'ex', 'mem', 'wb'] as const;
export type Etapa = (typeof ETAPAS)[number];

/** Por qué hay un hueco en el cauce. */
export const CAUSAS = ['datos', 'carga-y-uso', 'control', 'estructural', 'sin-segmentar'] as const;
export type CausaDeBurbuja = (typeof CAUSAS)[number];

export interface ConfiguracionDeCanal {
  /** El programa, en ensamblador de RISC-V. */
  readonly programa: string;
  /** Las primeras palabras de la memoria de datos, desde 0x2000. */
  readonly datos?: readonly number[];
  readonly registros?: readonly ValorInicial[];
  /** Tamaño de la memoria de datos; 4 KiB si no se dice. */
  readonly bytesDeDatos?: number;
  /** Si es falso, una instrucción no entra hasta que la anterior ha salido. */
  readonly segmentado: boolean;
  /**
   * ID deja esperando a la instrucción que lee un registro pendiente. Si es falso, nadie la detiene y
   * opera con el valor viejo.
   */
  readonly detectaRiesgos: boolean;
  /** Los atajos que llevan un resultado a quien lo espera sin pasar por el banco de registros. */
  readonly adelantamiento: boolean;
  /** La etapa en la que se sabe si se salta y adónde. */
  readonly resolucionDeSalto: 'id' | 'ex' | 'mem';
  /** Las instrucciones y los datos comparten una memoria que solo atiende una petición por ciclo. */
  readonly puertoUnicoDeMemoria: boolean;
  /** El banco de registros escribe en la primera mitad del ciclo y lee en la segunda. */
  readonly bancoEnDosMitades: boolean;
}

/** El cauce de los libros: atajos, saltos resueltos en EX, dos memorias y el banco en dos mitades. */
export const CAUCE_CLASICO = {
  segmentado: true,
  detectaRiesgos: true,
  adelantamiento: true,
  resolucionDeSalto: 'ex',
  puertoUnicoDeMemoria: false,
  bancoEnDosMitades: true,
} as const satisfies Omit<ConfiguracionDeCanal, 'programa'>;

/**
 * De dónde sale el valor que usa una instrucción: del banco de registros o de un atajo, que lo toma del
 * registro EX/MEM, del MEM/WB o del valor que WB está escribiendo en ese mismo ciclo.
 */
export type Origen = 'banco' | 'ex-mem' | 'mem-wb' | 'wb';

/** Un operando: lo que ponía en el banco cuando se leyó en ID y lo que de verdad entra en la operación. */
export interface Entrada {
  readonly registro: Registro;
  readonly leido: number;
  readonly usado: number;
  readonly origen: Origen;
  /** La instrucción que calculó el valor, si llega por un atajo. */
  readonly productor: number | null;
}

export interface InstruccionEnVuelo {
  readonly tipo: 'instruccion';
  /** El orden en que entró, contando desde 1. Una instrucción de un bucle entra muchas veces. */
  readonly id: number;
  /** Su posición en el programa. */
  readonly indice: number;
  readonly pc: number;
  readonly texto: string;
  /** Los valores de `rs1` y `rs2`; `null` si no los usa o si todavía no los tiene. */
  readonly entradas: readonly [Entrada | null, Entrada | null];
  /** Lo que ha calculado; `null` hasta que pasa por la etapa que opera. */
  readonly efecto: Efecto | null;
  /** El valor que escribirá en su registro, cuando ya existe. */
  readonly resultado: number | null;
  /** Lo que había en su registro de destino antes de escribirlo en WB. */
  readonly pisado: number | null;
  /** El fallo que ha provocado. Se atiende al llegar a WB, cuando ya no queda ninguna anterior dentro. */
  readonly parada: Parada | null;
}

export type Ocupante = InstruccionEnVuelo | { readonly tipo: 'burbuja'; readonly numero: number };

export type Etapas = Readonly<Record<Etapa, Ocupante | null>>;

/** Un hueco del cauce, con el motivo por el que se abrió. */
export interface Burbuja {
  readonly numero: number;
  readonly causa: CausaDeBurbuja;
  /** El ciclo y la etapa en que nació. */
  readonly ciclo: number;
  readonly etapa: Etapa;
  readonly motivo: string;
  /** La instrucción que la provoca y la que espera o sobra. */
  readonly causante: number | null;
  readonly afectada: number | null;
  /** Dentro del cauce, fuera después de pasar por WB, o tapada por una instrucción antes de avanzar. */
  readonly situacion: 'dentro' | 'fuera' | 'tapada';
}

/** Una fila del cuadro: por qué etapa pasó una instrucción en cada ciclo desde que entró. */
export interface Fila {
  readonly id: number;
  readonly indice: number;
  readonly pc: number;
  readonly texto: string;
  /** El ciclo en que entró en IF. */
  readonly entro: number;
  readonly etapas: readonly Etapa[];
  readonly salida: 'dentro' | 'retirada' | 'detenida' | 'anulada-por-salto' | 'anulada-por-fallo';
}

/** Adónde ha ido a parar cada ciclo, visto desde la salida del cauce. */
export interface Cuentas {
  readonly retiradas: number;
  /** Ciclos en los que WB está vacía porque la primera instrucción aún no ha llegado. */
  readonly arranque: number;
  /** Ciclos en los que por WB pasó una burbuja, según su causa. */
  readonly perdidos: Readonly<Record<CausaDeBurbuja, number>>;
  /** Burbujas que se han abierto, lleguen o no a la salida. */
  readonly burbujas: number;
  readonly atajos: number;
  readonly anuladas: number;
}

export interface EstadoDeCanal {
  readonly configuracion: ConfiguracionDeCanal;
  readonly programa: Programa;
  readonly errores: readonly ErrorDeEnsamblado[];
  readonly ciclo: number;
  /** La dirección que buscará IF. */
  readonly pc: number;
  readonly entradas: number;
  readonly etapas: Etapas;
  readonly x: readonly number[];
  readonly f: readonly number[];
  readonly memoria: Memoria;
  readonly parada: Parada | null;
  readonly cuentas: Cuentas;
  /** Las últimas burbujas y las últimas filas del cuadro, de la más vieja a la más joven. */
  readonly burbujas: readonly Burbuja[];
  readonly filas: readonly Fila[];
  /** Los registros que nombra el programa y las palabras de memoria con datos o tocadas. */
  readonly registros: readonly Registro[];
  readonly palabras: readonly number[];
}

export type AccionDeCanal =
  { readonly tipo: 'ciclo' } | { readonly tipo: 'retirar-una' } | { readonly tipo: 'ejecutar-todo' };

export type SucesoDeCanal = { readonly piezas: readonly string[] } & (
  | { readonly tipo: 'ciclo'; readonly ciclo: number; readonly dentro: number; readonly entra: string | null }
  | {
      readonly tipo: 'retirada';
      readonly texto: string;
      readonly escribe: { readonly registro: string; readonly valor: number } | null;
    }
  | {
      readonly tipo: 'memoria';
      readonly texto: string;
      readonly acceso: 'lee' | 'escribe';
      readonly direccion: number;
      readonly valor: number;
    }
  | {
      readonly tipo: 'atajo';
      readonly texto: string;
      readonly registro: string;
      readonly entrada: Entrada;
      /** Los dos operandos son el mismo registro y el valor llega a los dos. */
      readonly enLasDos: boolean;
    }
  | {
      readonly tipo: 'salto';
      readonly texto: string;
      readonly destino: number;
      readonly etapa: 'id' | 'ex' | 'mem';
      readonly sobran: number;
    }
  | { readonly tipo: 'burbuja'; readonly etapa: Etapa; readonly motivo: string }
  | { readonly tipo: 'parada'; readonly parada: Parada; readonly ciclo: number }
  | {
      readonly tipo: 'lote';
      readonly ciclos: number;
      readonly ciclo: number;
      readonly retiradas: number;
      readonly parada: Parada | null;
    }
  | { readonly tipo: 'ya-termino'; readonly ciclo: number }
  | { readonly tipo: 'programa-con-errores'; readonly linea: number; readonly mensaje: string }
);
