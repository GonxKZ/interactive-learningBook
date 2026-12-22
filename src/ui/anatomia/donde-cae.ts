/**
 * Dónde se abre el papelito de una pieza. Cae debajo del programa, o encima si solo cabe ahí, y así no tapa
 * ni una letra. Si no cabe entero en ninguno de los dos sitios, se arrima a la pieza sin taparla a ella.
 */
import { colocar } from '../editorial/cliente/colocar.ts';
import type { Caja, Colocacion, Entorno, Medidas } from '../editorial/cliente/colocar.ts';

export interface Papelito {
  /** El programa con sus números de paso. */
  readonly bloque: Caja;
  /** Lo que ocupa la pieza elegida. */
  readonly pieza: Caja;
}

export function dondeCae(
  { bloque, pieza }: Papelito,
  entorno: Omit<Entorno, 'columna'>,
  medidas: Medidas,
  opciones: { readonly desplazar: boolean },
): Colocacion {
  const enPagina = { ...entorno, columna: null };
  const fuera = colocar(bloque, enPagina, medidas, { desplazar: false });
  if (fuera.modo !== 'desplazar' && fuera.altoMaximo >= medidas.altoNatural) return fuera;
  const alLado = { ...pieza, izquierda: bloque.izquierda, derecha: bloque.derecha };
  return colocar(alLado, enPagina, medidas, opciones);
}
