/** Qué se lee en el sitio de una figura que todavía no se puede enseñar. */

/**
 * Lo más largo que cabe seguro en dos renglones de una pantalla de 320 px, medido en Chrome con los avisos de
 * los capítulos. Un título que no quepa se calla: a medias diría menos que nada.
 */
export const LARGO_DEL_AVISO = 83;

export interface Pendiente {
  /** Qué habrá, con su artículo: «un simulador». */
  readonly que: string;
  /** Cómo va: «Todavía se está construyendo». Se lee cuando no se sabe el título. */
  readonly falta: string;
  /** Su título, si sus datos ya están escritos. Admite el marcado mínimo de los datos. */
  readonly titulo?: string | null | undefined;
}

/** «Aquí irá un simulador: «El inodo y sus punteros».» */
export function avisoDe({ que, falta, titulo }: Pendiente): string {
  const sinTitulo = `Aquí irá ${que}. ${falta}.`;
  if (titulo === undefined || titulo === null) return sinTitulo;
  const conTitulo = `Aquí irá ${que}: «${titulo.replace(/\.$/u, '')}».`;
  return conTitulo.length <= LARGO_DEL_AVISO ? conTitulo : sinTitulo;
}
