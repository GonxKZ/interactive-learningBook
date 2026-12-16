/**
 * Las cosas con nombre del libro, tal como las conoce el buscador.
 *
 * Es poco y cabe entero en la memoria del navegador: capítulos, apartados, términos, láminas y sus
 * piezas, laboratorios, fórmulas, mitos, hitos y obras. Con esto se contesta mientras el lector escribe;
 * el texto completo de las páginas llega después, por otro camino.
 */
import type { Elemento } from '#dominio/conexiones/conexiones.ts';

export interface Nombrado {
  readonly elemento: Elemento;
  readonly titulo: string;
  /** Qué es y dónde está, tal como lo da el rotulador del libro. */
  readonly contexto: string;
  /** Otros nombres con los que se conoce: en inglés, abreviado, por su número. */
  readonly alias: readonly string[];
  /** Lo que lo describe sin ser su nombre: autores, año. */
  readonly datos: readonly string[];
  /** Términos que explica. Quien busca uno de ellos encuentra también dónde se explica. */
  readonly explica: readonly Elemento[];
}
