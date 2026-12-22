/** Lo que el lector elige en el mapa. El mapa no filtra nada: avisa, y el explorador decide. */
import type { IdCapitulo, IdRecurso } from '#dominio/compartido/identificadores.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';

export type Eleccion =
  /** Unos años, o `null` si son todos. */
  | { readonly tipo: 'anios'; readonly anios: Intervalo | null }
  /** La obra que se mira, o `null` para dejar de mirarla. */
  | { readonly tipo: 'obra'; readonly obra: IdRecurso | null }
  /** La pregunta de un capítulo, o `null` para quitarla. */
  | { readonly tipo: 'pregunta'; readonly pregunta: IdCapitulo | null }
  /** Las carpetas de una capa. Si ya estaban elegidas esas mismas, las quita. */
  | { readonly tipo: 'capa'; readonly carpetas: readonly string[] };

export class EleccionEnElMapa extends Event {
  static readonly tipo = 'eleccion-en-el-mapa';
  readonly eleccion: Eleccion;

  constructor(eleccion: Eleccion) {
    super(EleccionEnElMapa.tipo, { bubbles: true });
    this.eleccion = eleccion;
  }
}
