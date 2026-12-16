/**
 * Tipos de datos planos para la mesa `canal`: cauce clásico RISC-V de cinco etapas.
 */
import type { ErrorDeEnsamblado, Programa } from '../comun/riscv/ensamblador.ts';
import type { Registro } from '../comun/riscv/instrucciones.ts';
import type { Ancho, Memoria } from '../comun/riscv/memoria.ts';
import type { Parada, ValorInicial } from '../comun/riscv/maquina.ts';
import type { Efecto } from '../comun/riscv/semantica.ts';

export type Etapa = 'if' | 'id' | 'ex' | 'mem' | 'wb';

export const ETAPAS: readonly Etapa[] = ['if', 'id', 'ex', 'mem', 'wb'];

export type ResolucionDeSalto = 'id' | 'ex';

export type CausaDeBurbuja = 'datos-raw' | 'datos-carga-uso' | 'control' | 'estructural' | 'sin-segmentar';

export interface ConfiguracionDeCanal {
  /** Código fuente RISC-V que ejecuta el cauce. */
  readonly programa: string;
  /** Palabras iniciales en memoria a partir de 0x2000. */
  readonly datos?: readonly number[];
  /** Registros iniciales (aparte de `sp`, que apunta al final de los datos). */
  readonly registros?: readonly ValorInicial[];
  /** Tamaño de la memoria de datos en bytes (por omisión 4096). */
  readonly bytesDeDatos?: number;
  /** Si es `false`, una instrucción no entra hasta que la anterior termina WB (5 ciclos por instrucción). */
  readonly segmentado: boolean;
  /** Activa los atajos de adelantamiento EX/MEM→EX y MEM/WB→EX (y MEM/WB→ID si el salto va en ID). */
  readonly adelantamiento: boolean;
  /** En qué etapa se evalúan las bifurcaciones y los saltos: `'ex'` (2 ciclos) o `'id'` (1 ciclo). */
  readonly resolucionDeSalto: ResolucionDeSalto;
  /** Si es `true`, IF y MEM comparten un único puerto de memoria y MEM tiene prioridad. */
  readonly puertoUnicoDeMemoria: boolean;
}

/** Una instrucción viva dentro de una de las cinco etapas del cauce. */
export interface InstruccionEnVuelo {
  /** Identificador secuencial único de esta ejecución (1, 2, 3…). */
  readonly id: number;
  /** Índice dentro de `programa.instrucciones`. */
  readonly indice: number;
  readonly pc: number;
  readonly texto: string;
  /** Operandos ya leídos (pueden actualizarse por adelantamiento al entrar en EX). */
  readonly valorA: number;
  readonly valorB: number;
  /** Efecto calculado en EX (o en ID para un salto resuelto en ID). */
  readonly efecto: Efecto | null;
  /** Valor de escritura listo para WB (resultado de ALU, salto o carga leída en MEM). */
  readonly resultado: number | null;
  /** Si ya se evaluó un salto tomado en ID para no repetirlo en EX. */
  readonly saltoResueltoEnId: boolean;
  /** Si en MEM provocó una parada (carga/almacenamiento desalineado o fuera de memoria). */
  readonly paradaPendiente: Parada | null;
  /** Escritura en memoria validada en MEM que se confirma en WB para mantener el estado retirado exacto. */
  readonly escrituraMem: {
    readonly direccion: number;
    readonly ancho: Ancho;
    readonly valor: number;
  } | null;
}

/** Un hueco (burbuja) inyectado en el cauce, con su motivo exacto. */
export interface Burbuja {
  readonly numero: number;
  readonly ciclo: number;
  readonly etapa: Etapa;
  readonly causa: CausaDeBurbuja;
  readonly motivo: string;
  /** Registro implicado, si la causa es un riesgo de datos. */
  readonly registro: string | null;
  /** Número de instrucción en vuelo que bloqueó o vació el cauce, si aplica. */
  readonly instruccionCausante: number | null;
  /** Número de instrucción que esperó o se anuló, si aplica. */
  readonly instruccionAfectada: number | null;
}

/** Un atajo de adelantamiento usado en el último ciclo. */
export interface AtajoUsado {
  readonly origen: 'ex-mem' | 'mem-wb';
  readonly destino: 'ex' | 'id';
  readonly registro: string;
  readonly valor: number;
  readonly productor: number;
  readonly consumidor: number;
}

/** Una fila resumida del diagrama de ciclos para cada ciclo transcurrido. */
export interface FilaDeCiclo {
  readonly ciclo: number;
  readonly etapas: Readonly<Record<Etapa, number | null>>;
  readonly burbujaEnEx: CausaDeBurbuja | null;
  readonly burbujaEnIf: CausaDeBurbuja | null;
}

export interface ContadoresDeCanal {
  readonly retiradas: number;
  readonly burbujasDatos: number;
  readonly burbujasCargaUso: number;
  readonly burbujasControl: number;
  readonly burbujasEstructurales: number;
  readonly burbujasSinSegmentar: number;
  readonly adelantamientos: number;
  readonly instruccionesAnuladas: number;
}

export interface EstadoDeCanal {
  readonly configuracion: ConfiguracionDeCanal;
  readonly programa: Programa;
  readonly erroresDeEnsamblado: readonly ErrorDeEnsamblado[];
  readonly ciclo: number;
  readonly pc: number;
  readonly siguienteId: number;
  readonly etapas: Readonly<Record<Etapa, InstruccionEnVuelo | null>>;
  readonly x: readonly number[];
  readonly f: readonly number[];
  readonly memoria: Memoria;
  readonly parada: Parada | null;
  readonly contadores: ContadoresDeCanal;
  /** Registros relevantes del programa, fijados al iniciar para mantener piezas estables. */
  readonly registrosVisibles: readonly Registro[];
  /** Direcciones de palabras de memoria inicializadas o tocadas (ordenadas). */
  readonly palabrasVisibles: readonly number[];
  /** Burbujas ocurridas en esta ejecución (hasta un límite para mantener el estado ágil). */
  readonly burbujas: readonly Burbuja[];
  readonly totalBurbujasRegistradas: number;
  /** Atajos de adelantamiento activados en el último ciclo ejecutado. */
  readonly atajosDelCiclo: readonly AtajoUsado[];
  /** Diagrama de los últimos ciclos ejecutados. */
  readonly diagrama: readonly FilaDeCiclo[];
}

export type AccionDeCanal =
  { readonly tipo: 'ciclo' } | { readonly tipo: 'retirar-una' } | { readonly tipo: 'ejecutar-todo' };

export type SucesoDeCanal =
  | {
      readonly tipo: 'ciclo-avanzado';
      readonly ciclo: number;
      readonly resumen: string;
      readonly piezas: readonly string[];
    }
  | {
      readonly tipo: 'burbuja';
      readonly numero: number;
      readonly ciclo: number;
      readonly etapa: Etapa;
      readonly causa: CausaDeBurbuja;
      readonly motivo: string;
      readonly piezaBurbuja: string;
    }
  | {
      readonly tipo: 'atajo';
      readonly ciclo: number;
      readonly origen: 'ex-mem' | 'mem-wb';
      readonly destino: 'ex' | 'id';
      readonly registro: string;
      readonly valor: number;
    }
  | {
      readonly tipo: 'retirada';
      readonly ciclo: number;
      readonly id: number;
      readonly texto: string;
      readonly escritura: string | null;
      readonly piezaEscritura: string | null;
    }
  | {
      readonly tipo: 'parada';
      readonly ciclo: number;
      readonly causa: Parada['causa'];
      readonly direccion: number;
    }
  | {
      readonly tipo: 'lote-ejecutado';
      readonly ciclosAvanzados: number;
      readonly cicloFinal: number;
      readonly retiradasNuevas: number;
      readonly parada: Parada['causa'] | null;
    }
  | {
      readonly tipo: 'ya-termino';
      readonly ciclo: number;
    }
  | {
      readonly tipo: 'programa-con-errores';
      readonly linea: number;
      readonly mensaje: string;
    };
