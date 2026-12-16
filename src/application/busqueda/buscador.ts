/** Buscar en todo lo que hay en el libro: texto, términos, hitos, mitos, láminas y obras. */
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';

export interface Consulta {
  readonly texto: string;
  /** Solo estas clases. Vacía, todas. */
  readonly clases: readonly ClaseDeElemento[];
  readonly maximo: number;
}

export interface Hallazgo {
  readonly elemento: Elemento;
  readonly titulo: string;
  /** Dónde está, para distinguir dos resultados con el mismo título: «2·15 Ámbito y vida útil». */
  readonly contexto: string;
  /** El trozo de texto encontrado, partido para poder resaltar lo que coincide. */
  readonly extracto: readonly { readonly texto: string; readonly coincide: boolean }[];
}

export interface Buscador {
  /** Trae el índice. Conviene llamarlo cuando el lector se acerca a la caja, antes de que escriba. */
  readonly preparar: () => Promise<void>;
  /** De mejor a peor. Quien llama descarta las respuestas que llegan tarde. */
  readonly buscar: (consulta: Consulta) => Promise<readonly Hallazgo[]>;
}
