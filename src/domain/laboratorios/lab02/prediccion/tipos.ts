/**
 * Tipos de datos planos para la mesa `prediccion`: predictores de saltos y pila de retornos (RAS).
 */
import type { ErrorDeEnsamblado } from '../comun/riscv/ensamblador.ts';
import type { ValorInicial } from '../comun/riscv/maquina.ts';

export type TipoDePredictor =
  | 'estatico-tomado'
  | 'estatico-no-tomado'
  | 'btfnt'
  | 'un-bit'
  | 'dos-bits'
  | 'gshare'
  | 'tage';

export type TipoDeSalto = 'condicional' | 'llamada' | 'retorno';

/** Un salto concreto que entra al predictor, extraído de un programa RISC-V o escrito por el lector. */
export interface EventoDeSalto {
  readonly pc: number;
  readonly destino: number;
  readonly tomado: boolean;
  readonly tipo: TipoDeSalto;
  readonly texto: string;
}

export interface ConfiguracionDePrediccion {
  readonly predictor: TipoDePredictor;
  /** Código fuente RISC-V del que se extrae la tira real de saltos (si `tiraManual` no está definida). */
  readonly programa: string;
  readonly datos?: readonly number[];
  readonly registros?: readonly ValorInicial[];
  /** Tira manual de saltos (si se proporciona, sustituye a la ejecución del programa RISC-V). */
  readonly tiraManual?: readonly EventoDeSalto[];
  /** Límite de instrucciones al extraer la tira de un programa RISC-V (por omisión 2000). */
  readonly limiteDeInstrucciones?: number;
  /** Número de entradas de la tabla principal (potencia de dos, por omisión 16). */
  readonly tamanoTabla: number;
  /** Bits de historia global para gshare (por omisión 4). */
  readonly bitsHistoria: number;
  /** Longitudes de historia de las tablas etiquetadas de TAGE (por omisión [2, 4, 8, 16]). */
  readonly longitudesTage?: readonly number[];
  /** Activa la pila de direcciones de retorno (RAS) para predecir `ret`. */
  readonly usarRas: boolean;
  /** Profundidad de la RAS (por omisión 8; en Zen 4 son 32 por hilo). */
  readonly tamanoRas: number;
  /** Ciclos perdidos por cada predicción fallada (por omisión 15). */
  readonly penalizacionFallo: number;
}

export interface EntradaTage {
  readonly valida: boolean;
  readonly etiqueta: number;
  /** Contador saturado de 3 bits (0..7): 0..3 no tomado, 4..7 tomado. */
  readonly contador: number;
  /** Contador de utilidad de 2 bits (0..3). */
  readonly util: number;
}

export interface TablaTage {
  readonly longitudHistoria: number;
  readonly entradas: readonly EntradaTage[];
}

export interface EntradaBtb {
  readonly pc: number;
  readonly destino: number;
}

export interface EstadoInternoPredictor {
  /** Tabla de 1 bit (0..1) o de 2 bits (0..3) según el predictor; en TAGE es la tabla base T0 (0..3). */
  readonly tablaBase: readonly number[];
  /** Registro de historia global (bits más recientes en el extremo menos significativo). */
  readonly historiaGlobal: number;
  /** Tablas etiquetadas T1..TM de TAGE (vacío en el resto de predictores). */
  readonly tablasTage: readonly TablaTage[];
  /** Pila de direcciones de retorno (la cima es el último elemento). */
  readonly ras: readonly number[];
  /** Último destino visto por PC (BTB simplificada para comparar retornos sin RAS). */
  readonly btb: readonly EntradaBtb[];
}

/** Resultado completo de evaluar un salto en el predictor. */
export interface RegistroDePrediccion {
  readonly numero: number;
  readonly evento: EventoDeSalto;
  readonly prediccionTomada: boolean;
  readonly destinoPredicho: number;
  readonly acerto: boolean;
  /** Qué tabla o mecanismo tomó la decisión (p. ej. «Tabla T2 (historia 4)» o «Pila de retornos»). */
  readonly fuenteDecision: string;
  /** Índice consultado en la tabla principal o en la tabla proveedora, o -1 si no aplica. */
  readonly indiceUsado: number;
  /** En TAGE: 0 = tabla base, 1..M = tabla etiquetada proveedora; -1 en otros predictores. */
  readonly proveedorTage: number;
  /** En TAGE: tabla alternativa consultada, o -1. */
  readonly alternativaTage: number;
}

export interface EstadoDePrediccion {
  readonly procesados: number;
  readonly aciertos: number;
  readonly fallos: number;
  readonly ciclosPerdidos: number;
  readonly aciertosCondicionales: number;
  readonly fallosCondicionales: number;
  readonly aciertosRetorno: number;
  readonly fallosRetorno: number;
  readonly indice: number;
  readonly interno: EstadoInternoPredictor;
  readonly ultimo: RegistroDePrediccion | null;
  readonly historial: readonly RegistroDePrediccion[];
  /** Índices de `tablaBase` tocados alguna vez (ordenados, para piezas estables). */
  readonly indicesBaseVistos: readonly number[];
  readonly tira: readonly EventoDeSalto[];
  readonly erroresDeEnsamblado: readonly ErrorDeEnsamblado[];
  readonly configuracion: ConfiguracionDePrediccion;
}

export type AccionDePrediccion =
  | { readonly tipo: 'procesar' }
  | { readonly tipo: 'avanzar-lote'; readonly cantidad: number }
  | { readonly tipo: 'inyectar-salto'; readonly tomado: boolean; readonly pc?: number };

export type SucesoDePrediccion =
  | {
      readonly tipo: 'salto-evaluado';
      readonly registro: RegistroDePrediccion;
      readonly penalizacion: number;
      readonly piezasCambiadas: readonly string[];
    }
  | {
      readonly tipo: 'lote-evaluado';
      readonly cuantos: number;
      readonly aciertosNuevos: number;
      readonly fallosNuevos: number;
      readonly procesadosTotal: number;
    }
  | {
      readonly tipo: 'tira-terminada';
      readonly procesados: number;
    }
  | {
      readonly tipo: 'programa-con-errores';
      readonly linea: number;
      readonly mensaje: string;
    };
