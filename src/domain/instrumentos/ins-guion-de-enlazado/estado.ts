import type { Enlace, Queja, SeccionColocada } from './enlace.ts';
import type { Escrito, Fallo, Final, Tramo } from './arranque.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { IdDePrograma } from './programas.ts';

export interface Configuracion {
  readonly programa: IdDePrograma;
  readonly guion: string;
}

/** Por dónde va la historia, desde el texto del guion hasta `main`. */
export type Fase =
  | { readonly tipo: 'escrito' }
  | { readonly tipo: 'colocando'; readonly hechas: number }
  | { readonly tipo: 'enlazado' }
  | { readonly tipo: 'no-enlaza' }
  | { readonly tipo: 'grabado' }
  | { readonly tipo: 'leida' }
  | { readonly tipo: 'copiada' }
  | { readonly tipo: 'borrada' }
  | { readonly tipo: 'en-marcha' }
  | { readonly tipo: 'perdido'; readonly fallo: Fallo };

export interface Estado {
  readonly configuracion: Configuracion;
  /** Lo que sale de enlazar el guion, desde que se empieza a enlazar. */
  readonly enlace: Enlace | null;
  readonly fase: Fase;
  /** Lo que el procesador ha leído de las dos primeras palabras. */
  readonly registros: { readonly pila: number; readonly entra: number } | null;
  readonly escrito: Escrito;
  readonly final: Final | null;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'cambiar-guion'; readonly guion: string }
  | { readonly tipo: 'cambiar-programa'; readonly programa: IdDePrograma };

export type Hecho =
  | { readonly tipo: 'coloca'; readonly seccion: SeccionColocada }
  | { readonly tipo: 'enlaza'; readonly bytes: number }
  | { readonly tipo: 'se-queja'; readonly quejas: readonly Queja[] }
  | { readonly tipo: 'graba'; readonly bytes: number; readonly secciones: readonly SeccionColocada[] }
  | { readonly tipo: 'lee-la-tabla'; readonly pila: number; readonly entra: number }
  | { readonly tipo: 'copia'; readonly tramo: NonNullable<Escrito['copia']>; readonly esLaCaja: boolean }
  | { readonly tipo: 'borra'; readonly tramo: Tramo; readonly faltaAlgo: boolean }
  | { readonly tipo: 'corre'; readonly final: Final }
  | { readonly tipo: 'falla'; readonly fallo: Fallo }
  | { readonly tipo: 'guion-nuevo' }
  | { readonly tipo: 'programa-nuevo'; readonly programa: IdDePrograma }
  | { readonly tipo: 'no-queda-nada' };

/** Lo que ha pasado y las piezas en las que se nota. */
export interface Suceso {
  readonly hecho: Hecho;
  readonly piezas: readonly IdPieza[];
}
