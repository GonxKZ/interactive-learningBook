/** Cómo se dicen los números en las mesas del laboratorio 2. */

export const hexadecimal = (valor: number): string => `0x${(valor >>> 0).toString(16)}`;

/** «1 ciclo», «3 ciclos». */
export const contar = (cuantos: number, singular: string, plural: string): string =>
  `${String(cuantos)} ${cuantos === 1 ? singular : plural}`;
