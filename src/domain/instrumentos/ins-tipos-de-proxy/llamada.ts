/** Una llamada en el dibujo: quién la hace, hasta dónde llega y qué contesta. */
export interface Llamada {
  readonly quien: string;
  readonly llama: string;
  readonly llega: 'proxy' | 'de-verdad';
  /** Lo que han contestado. Vacío mientras no se sepa. */
  readonly dice: string;
  readonly como: 'a-medias' | 'hecha' | 'se-pierde';
}

/** Lo que hace un paso: cómo queda todo, la llamada que empieza o que sigue, y cómo se cuenta. */
export interface Avance<Mundo> {
  readonly mundo: Mundo;
  readonly llamada: Llamada;
  /** Si es una nueva, o la que ese mismo dejó a medias. */
  readonly nueva: boolean;
  readonly texto: string;
}
