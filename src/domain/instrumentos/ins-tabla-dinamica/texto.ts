/** Las palabras que comparten la tabla, el motor y las piezas. */

/** «a, b y c». */
export const enumerar = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

export const casillas = (cuantas: number): string => (cuantas === 1 ? '1 casilla' : `${cuantas} casillas`);
