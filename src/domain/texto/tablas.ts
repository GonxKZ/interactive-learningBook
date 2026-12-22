/**
 * Cómo se ve una tabla en la página de un teléfono. Una estrecha cabe tal cual. En una ancha, cada fila pasa a
 * ser una ficha: arriba su primera celda, y debajo las demás con el nombre de su columna. Así no hay que
 * llevarla de lado con el dedo y puede partirse entre dos páginas.
 */
import { vaEntero } from './uniones.ts';

export type EnEstrecho = 'cabe' | 'fichas';

/** Lo que cabe a lo ancho en un teléfono de 320 px, en letras del tamaño de una tabla. */
const LETRAS = 34;
/** Lo que cabe en una página ancha con la letra que llevan las tablas. */
const LETRAS_EN_ANCHO = 70;
/** El aire que separa una columna de la siguiente. */
const AIRE = 2;

export interface TrozoDeCelda {
  readonly codigo: boolean;
  readonly texto: string;
}

/** Lo más largo de una celda que no se puede partir en dos renglones. */
export function loMasLargo(celda: readonly TrozoDeCelda[]): number {
  return Math.max(
    0,
    ...celda.flatMap(({ codigo, texto }) =>
      codigo && vaEntero(texto)
        ? [texto.length]
        : codigo
          ? []
          : texto.split(/[\s-]+/u).map((uno) => uno.length),
    ),
  );
}

/** `anchos` es, columna a columna, lo más largo que no se parte. */
export function enEstrecho(anchos: readonly number[]): EnEstrecho {
  return anchos.length < 3 && letrasDe(anchos) <= LETRAS ? 'cabe' : 'fichas';
}

/** Si ni en una página ancha cabe con la letra de las demás. */
export function esAncha(anchos: readonly number[]): boolean {
  return letrasDe(anchos) > LETRAS_EN_ANCHO;
}

function letrasDe(anchos: readonly number[]): number {
  return anchos.reduce((suma, ancho) => suma + ancho + AIRE, 0);
}
