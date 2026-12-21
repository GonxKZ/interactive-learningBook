/**
 * Superpone a una línea coloreada unos tramos marcados: las palabras que cambian entre dos versiones, o el
 * símbolo que el lector está señalando. Los trozos de color se parten por los bordes de los tramos, de
 * modo que cada carácter conserva su clase y además sabe si está marcado.
 */
import type { TrozoColoreado } from './colorear.ts';
import type { TramoDeTexto } from './comparar.ts';

export interface TrozoMarcado extends TrozoColoreado {
  readonly marcado: boolean;
}

export function marcar(
  linea: readonly TrozoColoreado[],
  tramos: readonly TramoDeTexto[],
): readonly TrozoMarcado[] {
  const dentro = (posicion: number): boolean =>
    tramos.some(({ desde, hasta }) => posicion >= desde && posicion < hasta);
  const resultado: TrozoMarcado[] = [];
  let posicion = 0;
  for (const { texto, clase } of linea) {
    let inicio = 0;
    for (let i = 1; i <= texto.length; i++) {
      // Se corta donde cambia el marcado o donde acaba el trozo.
      if (i === texto.length || dentro(posicion + i) !== dentro(posicion + inicio)) {
        resultado.push({ texto: texto.slice(inicio, i), clase, marcado: dentro(posicion + inicio) });
        inicio = i;
      }
    }
    posicion += texto.length;
  }
  return resultado;
}
