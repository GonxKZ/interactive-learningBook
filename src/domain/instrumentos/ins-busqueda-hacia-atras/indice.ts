/** El índice FM del capítulo, con los nombres de `bwt.py`: la columna L, la F y las dos cuentas que llevan de una a otra. */

/** Con esta letra acaba el texto, y va antes que todas. */
export const FIN = '$';

export interface Indice {
  /** El texto, con el `$` puesto. */
  readonly texto: string;
  /** La primera letra de cada vuelta ordenada, y la última. */
  readonly primera: readonly string[];
  readonly ultima: readonly string[];
}

/** Las vueltas del texto en orden. El `$` va delante de cualquier letra. */
export function indexar(sinFin: string): Indice {
  const texto = `${sinFin}${FIN}`;
  const vueltas = Array.from(texto, (_, lugar) => texto.slice(lugar) + texto.slice(0, lugar)).toSorted(
    (una, otra) => (una < otra ? -1 : 1),
  );
  return {
    texto,
    primera: vueltas.map((vuelta) => vuelta.charAt(0)),
    ultima: vueltas.map((vuelta) => vuelta.slice(-1)),
  };
}

/** Cuántas letras del texto son menores: dónde empieza el grupo de esa letra en F. */
export const antes = ({ ultima }: Indice, letra: string): number =>
  ultima.filter((otra) => otra < letra).length;

/** Cuántas iguales hay en L por encima de una fila. */
export const van = ({ ultima }: Indice, letra: string, fila: number): number =>
  ultima.slice(0, fila).filter((otra) => otra === letra).length;

export const estaEn = ({ ultima }: Indice, letra: string): boolean => ultima.includes(letra);

/** A qué fila de F salta la letra que hay en L en esa fila. */
export const salto = (indice: Indice, fila: number): number => {
  const letra = indice.ultima[fila] ?? FIN;
  return antes(indice, letra) + van(indice, letra, fila);
};
