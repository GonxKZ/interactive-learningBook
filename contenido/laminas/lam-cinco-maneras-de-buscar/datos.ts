/**
 * Lo que salió al ejecutar los programas de `ejemplos/pruebas-que-buscan`, que es lo que se dibuja. Una prueba comprueba
 * que sigue siendo lo mismo.
 */

/** Los nueve números de los que sale la mitad de los casos, de menor a mayor. */
export const BORDES = ['MENOR', 'MENOR + 1', '-2', '-1', '0', '1', '2', 'MAYOR - 1', 'MAYOR'] as const;

/** La línea de `cuentas.c` que se cambia en cada copia, en el orden en que se hacen. */
export const MUTANTES = [
  14, 18, 22, 14, 18, 22, 27, 28, 28, 34, 35, 28, 28, 28, 35, 27, 34, 29, 36, 27, 28, 34, 35,
] as const;
/** Los que dejan vivos las pruebas a mano, contados desde 0. A los dos primeros no los mata nadie. */
export const NO_CAMBIAN = [3, 5] as const;
export const SIN_MIRAR = [11, 14, 22] as const;

/** Los programas al azar, y cuántos escriben cosas distintas según quién los compile. */
export const PROGRAMAS = 150;
export const DISTINTOS = 14;

/**
 * Los estados a uno, dos, tres y cuatro pasos del primero. De cada uno, a cuál del nivel de antes hay que volver, contado
 * desde 0.
 */
export const VIENEN_DE = [
  [0],
  [0, 0, 0],
  [0, 0, 0, 0, 0, 1],
  [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 3, 3],
] as const;
/** El camino hasta el primero que está mal: qué estado es de cada nivel. */
export const HASTA_EL_MALO = [0, 0, 1, 6] as const;
