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

export interface Estado {
  readonly configuracion: Configuracion;
  readonly momento: number;
  readonly copiando: Tarea | null;
  readonly calculando: Tarea | null;
  /** Cuántos lotes han llegado ya a la tarjeta. */
  readonly copiados: number;
  readonly calculados: number;
  /** Lo que han trabajado el cable y la tarjeta, sin contar lo que está a medias. */
  readonly ocupado: { readonly cable: number; readonly calculo: number };
}

export type Accion =
  | { readonly tipo: 'copiar' }
  | { readonly tipo: 'calcular' }
  | { readonly tipo: 'esperar' }
  | { readonly tipo: 'repartir'; readonly lote: number }
  | { readonly tipo: 'cambiar-enlace'; readonly enlace: Enlace }
  | { readonly tipo: 'cambiar-solape'; readonly solapar: boolean };

export type Motivo =
  | 'cable-ocupado'
  | 'no-quedan-lotes'
  | 'sin-bufer'
  | 'tarjeta-ocupada'
  | 'no-ha-llegado'
  | 'solo-llevar'
  | 'nada-en-marcha'
  | 'ya-ha-empezado'
  | 'lote-imposible'
  | 'demasiados-lotes'
  | 'ya-estaba-asi';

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
  | { readonly tipo: 'repartido'; readonly lotes: number; readonly bytes: number }
  | { readonly tipo: 'otro-enlace'; readonly enlace: Enlace }
  | { readonly tipo: 'otro-solape'; readonly solapar: boolean }
  | { readonly tipo: 'no-procede'; readonly motivo: Motivo };
