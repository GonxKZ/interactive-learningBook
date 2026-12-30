/** Las dos columnas con sus letras numeradas, y los hilos que van de una a otra. */
import type { Estado, Salto, Suceso } from '#dominio/instrumentos/ins-busqueda-hacia-atras/motor.ts';

export interface Letra {
  readonly letra: string;
  /** Cuál es entre las iguales, contando desde arriba. La primera es la 1. */
  readonly cual: number;
}

export const numeradas = (columna: readonly string[]): readonly Letra[] =>
  columna.map((letra, fila) => ({
    letra,
    cual: columna.slice(0, fila + 1).filter((otra) => otra === letra).length,
  }));

/** Los saltos del último paso. */
export const saltosDe = (sucesos: readonly Suceso[]): readonly Salto[] =>
  sucesos.flatMap((suceso) => (suceso.tipo === 'lee' ? suceso.saltos : []));

/** De la L, a la derecha, a la F, a la izquierda. A lo ancho va de 0 a 1 y a lo alto, en filas. */
export const hilo = ({ de, a }: Salto): string =>
  `M1 ${de + 0.5}C0.5 ${de + 0.5} 0.5 ${a + 0.5} 0 ${a + 0.5}`;

/** Las filas de L que se han mirado para dar el último paso: las que quedaban antes de él. */
export function miradas(anterior: Estado | null): readonly [desde: number, hasta: number] | null {
  return anterior === null || anterior.desde >= anterior.hasta ? null : [anterior.desde, anterior.hasta];
}
