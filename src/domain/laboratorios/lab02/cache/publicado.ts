/**
 * Lo que otros midieron en máquinas de verdad y citan las escenas. Nada de esto lo calcula el motor, que solo
 * usa las latencias para sumar ciclos.
 */

/** Ulrich Drepper, «What Every Programmer Should Know About Memory» (2007). */
export const DREPPER = {
  /** Ciclos hasta tener el dato en un Pentium M, según Intel (§3.2, p. 16). */
  latencias: { l1: 3, l2: 14, memoria: 240 },
  /** Ciclos por nodo en un Pentium 4, con una lista que no cabe en la caché (figuras 3.10 y 3.15, pp. 21 y 23). */
  lista: { enOrden: 9, barajada: 450 },
  /** Segundos en rellenar una matriz mucho mayor que la caché (tabla 6.1, p. 48). */
  matriz: { filas: '0,048', columnas: '0,127' },
  /** Lo que tarda en multiplicar dos matrices por bloques, de cada cien que tardaba sin ellos (tabla 6.2, p. 51). */
  producto: { lado: 1000, porBloques: '17,3' },
} as const;

/** Igor Ostrovsky, «Gallery of Processor Cache Effects» (2010), ejemplo 1: milisegundos. */
export const OSTROVSKY = { todos: 80, unoDeCada16: 78 } as const;
