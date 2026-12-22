import type { IdServidor } from './reglas.ts';

/** Cómo encuentra su disco un servidor que vuelve a arrancar. */
export type Disco = 'intacto' | 'vacio';

export type AccionDeRaft =
  /** Con reloj: deja correr el tiempo hasta lo siguiente que cambia algo. */
  | { readonly tipo: 'seguir' }
  /** Un mensaje que está de camino llega ya, más tarde, nunca o dos veces. */
  | { readonly tipo: 'entregar'; readonly mensaje: string }
  | { readonly tipo: 'retrasar'; readonly mensaje: string; readonly ms: number }
  | { readonly tipo: 'perder'; readonly mensaje: string }
  | { readonly tipo: 'duplicar'; readonly mensaje: string }
  /** Se corta o se arregla el cable que une a dos servidores. */
  | { readonly tipo: 'cortar'; readonly uno: IdServidor; readonly otro: IdServidor }
  | { readonly tipo: 'reparar'; readonly uno: IdServidor; readonly otro: IdServidor }
  /** Se cortan todos los cables que unen a un lado con el otro. */
  | { readonly tipo: 'partir'; readonly lado: readonly IdServidor[] }
  | { readonly tipo: 'reparar-todo' }
  | { readonly tipo: 'apagar'; readonly servidor: IdServidor }
  | { readonly tipo: 'encender'; readonly servidor: IdServidor; readonly disco: Disco }
  /** Apagar y encender de una vez. */
  | { readonly tipo: 'reiniciar'; readonly servidor: IdServidor; readonly disco: Disco }
  /** El reloj de un servidor se adelanta hasta que le vence el plazo. */
  | { readonly tipo: 'adelantar'; readonly servidor: IdServidor }
  /** Un cliente pide algo a un servidor. */
  | { readonly tipo: 'pedir'; readonly servidor: IdServidor }
  /** Por rondas: se presenta y pide el voto a los que alcanza, y si le falta mandato insiste. */
  | { readonly tipo: 'convocar'; readonly servidor: IdServidor; readonly alcanza: readonly IdServidor[] }
  /** Por rondas: el líder manda a otro lo que le falta y espera su respuesta. */
  | { readonly tipo: 'copiar'; readonly de: IdServidor; readonly a: IdServidor };
