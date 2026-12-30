/** Lo que se elige antes de empezar y lo que se sabe de la transferencia en cada momento. Tiempos en nanosegundos. */

export type Generacion = 3 | 4;
export type Carriles = 1 | 4 | 8 | 16;

export interface Enlace {
  readonly generacion: Generacion;
  readonly carriles: Carriles;
}

export interface Configuracion {
  /** Los bytes que hay que llevar a la tarjeta. */
  readonly total: number;
  /** Los que van en cada envío. El último lleva lo que quede. */
  readonly lote: number;
  readonly enlace: Enlace;
  /** Lo que cuesta poner en marcha un envío, lleve lo que lleve. */
  readonly arranque: number;
  /** Bytes por nanosegundo que procesa la tarjeta, o `null` si solo se trata de llevarlos. */
  readonly calculo: number | null;
  /** Si se copia un lote mientras se calcula con el anterior. Hacen falta dos búferes. */
  readonly solapar: boolean;
}

/** Algo que está ocurriendo con un lote. Los lotes se numeran desde el 1. */
export interface Tarea {
  readonly lote: number;
  readonly empezo: number;
  readonly acaba: number;
}

/** Un envío primero se prepara y luego viaja. */
export interface Copia extends Tarea {
  /** Cuándo acaba de prepararse y sale el primer byte. */
  readonly viaja: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly momento: number;
  readonly copiando: Copia | null;
  readonly calculando: Tarea | null;
  /** Cuántos lotes han llegado ya a la tarjeta. */
  readonly copiados: number;
  readonly calculados: number;
  /** Todo lo que se ha puesto en marcha hasta ahora, en orden. El último puede estar a medias. */
  readonly envios: readonly Copia[];
  readonly calculos: readonly Tarea[];
  /** En qué se ha ido el tiempo del cable y el de la tarjeta, sin contar lo que está a medias. */
  readonly ocupado: { readonly arranque: number; readonly viaje: number; readonly calculo: number };
}

export type Accion =
  { readonly tipo: 'copiar' } | { readonly tipo: 'calcular' } | { readonly tipo: 'esperar' };

export type Motivo =
  | 'cable-ocupado'
  | 'no-quedan-lotes'
  | 'sin-bufer'
  | 'tarjeta-ocupada'
  | 'no-ha-llegado'
  | 'solo-llevar'
  | 'nada-en-marcha';

export type Suceso =
  | {
      readonly tipo: 'sale';
      readonly lote: number;
      readonly bytes: number;
      readonly arranque: number;
      readonly viaje: number;
    }
  | { readonly tipo: 'llega'; readonly lote: number; readonly quedan: number }
  | { readonly tipo: 'empieza-el-calculo'; readonly lote: number; readonly dura: number }
  | { readonly tipo: 'calculado'; readonly lote: number; readonly bufer: number }
  | { readonly tipo: 'no-procede'; readonly motivo: Motivo };
