/**
 * El paso de tinta a cuerpo: siempre el mismo, en todas las láminas y en la portada.
 *
 * Primero se despega, todavía en tinta, y cuando ya hay aire debajo entra la materia desde el lado de la luz. Si
 * empezaran a la vez, parecería que una foto tapa el dibujo. La vuelta va al revés y algo más deprisa: primero se
 * vuelve tinta y luego se posa.
 */
export interface Mandos {
  /** 0, impreso; 1, despegado de la página, con su sombra sobre el texto. */
  readonly levanta: number;
  /** 0, tinta; 1, materia. */
  readonly materia: number;
}

export const DURACION_AL_LEVANTAR = 1100;
export const DURACION_AL_POSAR = 760;

/** Sale con decisión y se posa sin rebote. */
const salida = (t: number): number => 1 - (1 - t) ** 3;
const tramo = (ms: number, de: number, a: number): number => Math.min(1, Math.max(0, (ms - de) / (a - de)));
const suave = (t: number): number => t * t * (3 - 2 * t);

/** Cómo está el dibujo `ms` milisegundos después de tocarlo. */
export function alLevantar(ms: number): Mandos {
  return { levanta: salida(tramo(ms, 0, 620)), materia: suave(tramo(ms, 240, DURACION_AL_LEVANTAR)) };
}

/** Cómo está `ms` milisegundos después de soltarlo. */
export function alPosar(ms: number): Mandos {
  return { levanta: 1 - suave(tramo(ms, 200, DURACION_AL_POSAR)), materia: 1 - suave(tramo(ms, 0, 460)) };
}
