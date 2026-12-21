/**
 * Lo que el modelo de `envios` necesita saber de la máquina, todo medido en ella. Cada cifra es un
 * número de nanosegundos o una serie de ellos según el tamaño; ninguna está escrita a mano: las de esta
 * GPU las escribe `pruebas/lab12/envios/contrastar.ts` en `medidas.ts`.
 */
import type { Serie } from '../comun/serie.ts';
import type { Fase } from './programa.ts';

/** En un stream, a la ida le sigue el cálculo; al cálculo, la vuelta; y a la vuelta, la ida del trozo siguiente. */
export type Traspaso = 'ida-calculo' | 'calculo-vuelta' | 'vuelta-ida';

/** Lo que tarda una llamada de CUDA en devolver el control al programa cuando no tiene que esperar. */
export interface CostesDeLlamada {
  /** `cudaMemcpyAsync` desde memoria fijada. */
  readonly copia: number;
  /** Lanzar un kernel. */
  readonly lanzamiento: number;
  /** `cudaEventRecord`. */
  readonly evento: number;
  /** Una espera (`cudaStreamSynchronize`, `cudaEventSynchronize`) que ya no tiene nada que esperar. */
  readonly sincronizar: number;
}

/** Una copia desde memoria paginable: cuánto dura en la GPU y cuándo devuelve el control. */
export interface CopiaPaginable {
  /** Cuánto dura la copia en la GPU, contando desde que empieza. */
  readonly gpu: Serie;
  /** Cuándo vuelve la llamada, contando desde que empieza la copia. */
  readonly vuelve: Serie;
}

export interface MedidasDeEnvios {
  /** La tarjeta, con su nombre comercial: «NVIDIA GeForce RTX 4070 Laptop GPU». */
  readonly gpu: string;
  /** Versión del runtime de CUDA con que se midió: «13.4». */
  readonly cuda: string;
  readonly motoresDeCopia: number;
  readonly llamadas: CostesDeLlamada;
  /** Desde que vuelve la llamada que encola una orden hasta que empieza, si nada la detiene. */
  readonly arranque: Readonly<Record<Fase, number>>;
  /**
   * Desde que acaba una orden hasta que empieza la siguiente del mismo stream, que va en otro motor: la
   * GPU tiene que enterarse de que la anterior ha terminado.
   */
  readonly traspaso: Readonly<Record<Traspaso, number>>;
  /** Desde que la GPU termina lo que se esperaba hasta que el procesador vuelve a trabajar. */
  readonly aviso: { readonly stream: number; readonly evento: number; readonly todo: number };
  /** Copias desde memoria fijada, encoladas seguidas: lo que ocupa cada una su motor. */
  readonly ida: Serie;
  readonly vuelta: Serie;
  readonly paginable: { readonly ida: CopiaPaginable; readonly vuelta: CopiaPaginable };
  /** Los dos kernels de la mesa: cuánto tardan según los bytes de su trozo. */
  readonly calculo: { readonly ligero: Serie; readonly pesado: Serie };
  /** Multiplicaciones y sumas por elemento de cada kernel. */
  readonly vueltasDelCalculo: { readonly ligero: number; readonly pesado: number };
  /** Lo que tarda el procesador en sumar los `float` de un resultado. */
  readonly usar: Serie;
  /**
   * Cuando suben y bajan datos a la vez, cada copia avanza a esta fracción de su ritmo a solas. En esta
   * máquina la de vuelta pierde mucho más que la de ida.
   */
  readonly aLaVez: { readonly ida: number; readonly vuelta: number };
}
