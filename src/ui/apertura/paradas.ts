/**
 * Los sitios en los que la película se para. Sin movimiento se va de uno en otro, y en el perfil cada uno tiene su nombre.
 * Lo que se cuenta de ellos está en `fotogramas.ts`, que no viaja al navegador con la película.
 */
export interface Parada {
  /** Segundo de la película. */
  readonly t: number;
  /** También el nombre de su imagen. */
  readonly id: string;
  /** Como lo llama el perfil, en una o dos palabras. */
  readonly corto: string;
  /** De qué lado de la línea cabe su nombre: a la derecha si se baja, a la izquierda si se sube, y en el fondo, en medio. */
  readonly tramo: 'baja' | 'fondo' | 'sube';
}

export const PARADAS: readonly Parada[] = [
  { t: 6.2, id: 'chips', corto: 'ocho chips', tramo: 'baja' },
  { t: 8.65, id: 'banco', corto: 'un banco', tramo: 'baja' },
  { t: 11, id: 'vasos', corto: 'ocho vasos', tramo: 'baja' },
  { t: 16.3, id: 'cristal', corto: 'silicio', tramo: 'fondo' },
  { t: 21.5, id: 'repuesta', corto: 'se llenan', tramo: 'sube' },
  { t: 24.8, id: 'vuelta', corto: 'dieciséis bytes', tramo: 'sube' },
];
