/** Buscar en todo lo que hay en el libro: texto, términos, hitos, mitos, láminas y obras. */
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';

export interface Consulta {
  readonly texto: string;
  /** Solo estas clases. Vacía, todas. */
  readonly clases: readonly ClaseDeElemento[];
  readonly maximo: number;
}

/**
 * Por qué ha salido un resultado. De más a menos directo: se llama así, se conoce también así (en
 * inglés, abreviado, por su número), explica un término que se llama así, lo dicen sus datos (autores,
 * año) o lo menciona su texto.
 */
export type Coincidencia = 'titulo' | 'otro-nombre' | 'explica' | 'datos' | 'texto';

export interface Fragmento {
  readonly texto: string;
  readonly coincide: boolean;
}

export interface Hallazgo {
  readonly elemento: Elemento;
  readonly titulo: string;
  /** Dónde está, para distinguir dos resultados con el mismo título: «2·15 Ámbito y vida útil». */
  readonly contexto: string;
  readonly coincidencia: Coincidencia;
  /**
   * El trozo de texto encontrado, partido para poder resaltar lo que coincide: el título, el otro
   * nombre, el término que explica, el dato o la frase del texto, según la coincidencia.
   */
  readonly extracto: readonly Fragmento[];
}

export interface Buscador {
  /** Trae el índice. Conviene llamarlo cuando el lector se acerca a la caja, antes de que escriba. */
  readonly preparar: () => Promise<void>;
  /** De mejor a peor. Quien llama descarta las respuestas que llegan tarde. */
  readonly buscar: (consulta: Consulta) => Promise<readonly Hallazgo[]>;
}
