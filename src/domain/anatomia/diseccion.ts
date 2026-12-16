/**
 * Disección: una anatomía cuyo dibujo es un texto.
 *
 * Desmonta una declaración, una expresión, una instrucción de máquina o una fórmula símbolo a símbolo.
 * Cada pieza ocupa uno o varios tramos del texto y se relaciona con las demás igual que en una lámina:
 * «este `*` necesita estos paréntesis», «esta `T` se deduce de aquel argumento».
 */
import type { Cita, IdDiseccion } from '../compartido/identificadores.ts';
import type { Tramo } from '../evidencia/evidencia.ts';
import type { Anatomia } from './anatomia.ts';
import type { IdPieza } from './relacion.ts';

export interface Diseccion extends Anatomia {
  readonly id: IdDiseccion;
  readonly titulo: string;
  readonly pregunta: string;
  readonly texto: string;
  /** Gramática para colorearlo: «cpp», «rust», «asm», «txt». */
  readonly gramatica: string;
  /** Dónde está cada pieza. Una pieza contenida en otra ocupa un tramo contenido en el suyo. */
  readonly tramos: Readonly<Record<IdPieza, readonly [Tramo, ...Tramo[]]>>;
  /** Cómo se lee entero, en voz alta y en español. */
  readonly seLee: string;
  readonly fuentes: readonly [Cita, ...Cita[]];
}
