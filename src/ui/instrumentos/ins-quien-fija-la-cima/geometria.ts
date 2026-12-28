/**
 * El montón como una torre que crece hacia arriba, dibujada a escala. Todo lo que hay a lo alto se cuenta en bytes desde
 * el suelo, y cien páginas ocupan el dibujo entero.
 */
import type { Estado, Trozo } from '#dominio/instrumentos/ins-quien-fija-la-cima/motor.ts';

export const PAGINA = 4096;
/** Llega para el montón más alto de las escenas y para el umbral más largo. */
export const ALTURA = 100 * PAGINA;
/** Por debajo de esto, un trozo a escala es una raya. Se queda así, y su nombre va al lado en un banderín. */
export const FINO = 8 * PAGINA;

export interface Banderin {
  readonly trozo: Trozo;
  /** Los que tiene debajo, tan cerca que no cabrían los dos a su altura. */
  readonly encimaDe: number;
}

/** Los trozos que a escala no se podrían leer ni tocar, de abajo arriba. */
export function banderinesDe(trozos: readonly Trozo[]): readonly Banderin[] {
  const finos = trozos.filter(({ mide }) => mide < FINO);
  return finos.map((trozo, lugar) => {
    let encimaDe = 0;
    // Cada uno se apoya en el de debajo, y ese, en el suyo.
    for (let otro = lugar; otro > 0; otro -= 1) {
      const [este, anterior] = [finos[otro], finos[otro - 1]];
      if (este === undefined || anterior === undefined || este.en - anterior.en >= FINO) break;
      encimaDe += 1;
    }
    return { trozo, encimaDe };
  });
}

/** Lo que un bloque con su propia zona escribe delante de sus datos. */
const CABECERA_APARTE = 16;

/** Las páginas con un marco detrás, las del montón y las de los bloques que van aparte. */
export const paginasEnMemoria = ({ presentes, aparte }: Pick<Estado, 'presentes' | 'aparte'>): number =>
  presentes.reduce((total, { desde, hasta }) => total + hasta - desde, 0) +
  aparte.reduce((total, { pidio }) => total + Math.ceil((pidio + CABECERA_APARTE) / PAGINA), 0);

/** Una medida en bytes, como parte de la altura del dibujo. No se sale por arriba. */
export const aEscala = (bytes: number): number => Math.min(1, bytes / ALTURA);
