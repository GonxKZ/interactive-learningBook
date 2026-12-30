/** Una función que consigue tres cosas y puede tener que salir a medias. */

export const VERSIONES = ['goto', 'returns', 'objetos'] as const;
export type Version = (typeof VERSIONES)[number];

/** Lo que hace la función, en orden. Las tres primeras consiguen algo que hay que devolver. */
export const LLAMADAS = ['cerrojo', 'bufer', 'archivo', 'avisar', 'escribir', 'sincronizar'] as const;
export type Llamada = (typeof LLAMADAS)[number];

/** En el orden en que se devuelven, que es el contrario al que se consiguen. */
export const RECURSOS = ['archivo', 'bufer', 'cerrojo'] as const satisfies readonly Llamada[];
export type Recurso = (typeof RECURSOS)[number];

export interface Configuracion {
  readonly version: Version;
  /** Si en medio se llama a `avisar`, que puede lanzar una excepción. */
  readonly conAviso: boolean;
  /** La que falla si nadie elige, o `null` si todas van bien. */
  readonly falla: Llamada | null;
}

export interface Estado extends Configuracion {
  /** Las llamadas que han ido bien. */
  readonly hechas: readonly Llamada[];
  /** Por dónde se está saliendo, o `null` si todavía no se sale. */
  readonly salePor: Llamada | 'final' | null;
  readonly tiene: readonly Recurso[];
  readonly devueltos: readonly Recurso[];
  readonly fuera: boolean;
}

export type Accion =
  | { readonly tipo: 'llamar'; readonly va: 'bien' | 'mal' }
  /** La limpieza que toque ahora. */
  | { readonly tipo: 'devolver' }
  | { readonly tipo: 'salir' };

export type Suceso =
  | {
      readonly tipo: 'llamada';
      readonly cual: Llamada;
      readonly version: Version;
      readonly va: 'bien' | 'mal';
      /** Lo que se tiene en ese momento. */
      readonly tiene: readonly Recurso[];
      /** Si con esta se ha acabado y se sale por el final. */
      readonly ultima: boolean;
    }
  | { readonly tipo: 'devuelto'; readonly cual: Recurso; readonly version: Version }
  | { readonly tipo: 'salida'; readonly quedan: readonly Recurso[] }
  | { readonly tipo: 'no-procede'; readonly motivo: string };
