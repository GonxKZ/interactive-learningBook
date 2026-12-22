import type { ClaseDeAcceso } from '#dominio/cortex-m/mpu.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

/** Un acceso que pide el programa. El modelo los trata todos como de una palabra. */
export interface Pedido {
  readonly clase: ClaseDeAcceso;
  readonly direccion: number;
  /** Lo que se escribe; no se usa al leer ni al ejecutar. */
  readonly valor: number;
}

/** Una palabra de la que se sabe algo. */
export interface Palabra {
  readonly direccion: number;
  readonly valor: number;
  /** Los bits cuyo valor se conoce, como una máscara. En los demás hay lo que hubiera al encender. */
  readonly conocidos: number;
}

export interface Configuracion {
  readonly accesos: readonly Pedido[];
  /** Palabras que ya tienen un valor al empezar. */
  readonly palabras: readonly { readonly direccion: number; readonly valor: number }[];
}

export type Fallo = 'nadie-contesta' | 'no-ejecutable';

/** Cómo ha acabado un acceso. */
export interface Resultado {
  readonly pedido: Pedido;
  readonly region: IdPieza;
  /** El circuito que ha contestado, o `null`. */
  readonly contesta: IdPieza | null;
  readonly fallo: Fallo | null;
  /** La palabra a la que ha llegado de verdad: si se usó un alias, la del bit. */
  readonly palabra: number;
  /** El bit, del 0 al 31, si el acceso iba a un alias. */
  readonly bit: number | null;
  /** Lo que se ha leído, si se conoce entero. */
  readonly leido: number | null;
  /** La palabra antes y después de escribir, si se conocen enteras. */
  readonly antes: number | null;
  readonly despues: number | null;
  /** Los bits de la palabra que han cambiado, o que ahora se conocen y antes no. */
  readonly cambian: readonly number[];
}

export interface EnCurso {
  readonly pedido: Pedido;
  readonly region: IdPieza;
  readonly bit: number | null;
}

export interface Estado {
  readonly pendientes: readonly Pedido[];
  readonly enCurso: EnCurso | null;
  readonly hechos: readonly Resultado[];
  readonly palabras: readonly Palabra[];
}

export type Accion = { readonly tipo: 'avanzar' } | { readonly tipo: 'pedir'; readonly pedido: Pedido };

export type Suceso =
  | { readonly tipo: 'cae'; readonly pedido: Pedido; readonly region: IdPieza }
  | { readonly tipo: 'es-un-alias'; readonly direccion: number; readonly bit: number }
  | { readonly tipo: 'acaba'; readonly resultado: Resultado }
  | { readonly tipo: 'pedido'; readonly pedido: Pedido }
  | { readonly tipo: 'no-queda-nada' }
  | { readonly tipo: 'no-es-una-direccion' }
  | { readonly tipo: 'no-cabe' };
