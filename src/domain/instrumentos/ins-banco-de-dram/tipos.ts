/** Lo que se elige antes de empezar y lo que se sabe del banco en cada momento. Los tiempos van en nanosegundos. */

export interface Tiempos {
  /** De la orden de abrir una fila a poder leerla: tRCD. */
  readonly abrir: number;
  /** De pedir una columna a tener el dato: CL. */
  readonly leer: number;
  /** Lo que tarda en cerrarse una fila: tRP. */
  readonly cerrar: number;
  /** Lo que una fila tiene que seguir abierta para que sus celdas se rellenen: tRAS. */
  readonly rellenar: number;
}

export interface Refresco {
  /** De un repaso de todas las filas al siguiente. */
  readonly cada: number;
  /** Lo que el banco pasa sin atender a nadie en cada repaso. */
  readonly dura: number;
}

/** Un programa que abre por turnos dos filas del mismo banco, sin descanso. */
export interface Golpeo {
  readonly filas: readonly [number, number];
  /** Cuántas veces abre cada fila en un paso de la simulación. */
  readonly tanda: number;
  /** Repasos después de los cuales lo deja. */
  readonly repasos: number;
}

export interface Configuracion {
  readonly tiempos: Tiempos;
  /** La fila que quiere cada petición, por orden de llegada. */
  readonly cola: readonly number[];
  readonly bufer: 'uno-por-banco' | 'uno-por-subarray';
  readonly refresco: Refresco | null;
  readonly golpeo: Golpeo | null;
}

export interface Peticion {
  readonly numero: number;
  readonly fila: number;
  /** El momento en que se pidió. */
  readonly llego: number;
}

/** Qué encontró una petición al llegar: su fila abierta, el búfer vacío o la fila de otra. */
export type Caso = 'acierto' | 'vacio' | 'conflicto';

export interface Atendida extends Peticion {
  readonly caso: Caso;
  /** Desde que llega hasta que el banco se pone con ella. */
  readonly espero: number;
  /** Desde entonces hasta que tiene su dato. */
  readonly tardo: number;
}

export interface FilaAbierta {
  readonly fila: number;
  readonly desde: number;
}

export interface Golpes {
  readonly fila: number;
  readonly cuantos: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly momento: number;
  readonly pendientes: readonly Peticion[];
  readonly atendidas: readonly Atendida[];
  /** Una por búfer como mucho, de menor a mayor. */
  readonly abiertas: readonly FilaAbierta[];
  readonly aperturas: number;
  /** Lo que se está haciendo para la primera de la cola, o `null` si el banco no ha empezado con ella. */
  readonly encargo: { readonly desde: number; readonly caso: Caso } | null;
  /** Cuánto llevaba abierta la última fila que se cerró. */
  readonly ultimoCierre: number | null;
  readonly repasos: number;
  readonly proximoRepaso: number | null;
  /** Veces que se han abierto las vecinas de cada fila desde que se rellenó por última vez. */
  readonly golpes: readonly Golpes[];
  readonly estropeadas: readonly number[];
}

export type Accion =
  | { readonly tipo: 'cerrar'; readonly fila: number }
  | { readonly tipo: 'abrir'; readonly fila: number }
  | { readonly tipo: 'leer' }
  | { readonly tipo: 'repasar' }
  | { readonly tipo: 'golpear' }
  | { readonly tipo: 'adelantar'; readonly peticion: number }
  | { readonly tipo: 'pedir'; readonly fila: number };

export type Motivo =
  | 'no-esta-abierta'
  | 'no-hay-tal-fila'
  | 'ya-esta-abierta'
  | 'bufer-ocupado'
  | 'cola-vacia'
  | 'fila-sin-abrir'
  | 'nadie-repasa'
  | 'nadie-golpea'
  | 'toca-repasar'
  | 'no-esta-en-la-cola'
  | 'ya-es-la-primera'
  | 'cola-llena';

export type Suceso =
  | { readonly tipo: 'cerrada'; readonly fila: number; readonly espera: number }
  | { readonly tipo: 'abierta'; readonly fila: number }
  | { readonly tipo: 'leida'; readonly atendida: Atendida }
  | {
      readonly tipo: 'repasadas';
      readonly cerradas: readonly number[];
      /** Las que habían recibido golpes, que vuelven a empezar de cero. */
      readonly rellenadas: readonly number[];
    }
  | {
      readonly tipo: 'golpeadas';
      readonly filas: readonly [number, number];
      readonly veces: number;
      readonly vecinas: readonly number[];
    }
  | { readonly tipo: 'estropeada'; readonly fila: number; readonly golpes: number }
  | { readonly tipo: 'adelantada'; readonly peticion: Peticion }
  | { readonly tipo: 'pedida'; readonly peticion: Peticion }
  | { readonly tipo: 'no-procede'; readonly motivo: Motivo; readonly fila: number | null };
