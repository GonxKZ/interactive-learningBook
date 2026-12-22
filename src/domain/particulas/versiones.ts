/**
 * Las versiones de la caja: qué cambia en cada una respecto de la anterior. Los programas están en
 * `ejemplos/particulas/cpu`.
 *
 * Todas, menos P0, suman las fuerzas en el mismo orden y dan los mismos bits. Por eso el libro las mueve con
 * el mismo motor. Lo que cambia de una a otra es dónde está cada byte, qué hay que leer y quién lo calcula.
 */
import type { Disposicion } from './memoria.ts';

export interface VersionDeLaCaja {
  readonly nombre: string;
  /** Qué cambia respecto de la anterior, en una frase. */
  readonly cambio: string;
  readonly disposicion: Disposicion;
  /** Cuántas partículas se calculan a la vez en un registro. */
  readonly carriles: number;
  /** Entre cuántos hilos se reparte el paso. */
  readonly hilos: number;
}

export const VERSIONES = {
  P0: {
    nombre: 'P0 · Todas con todas',
    cambio: 'Cada partícula mira a todas las demás, y nadie cambia de sitio en la memoria.',
    disposicion: 'estructuras',
    carriles: 1,
    hilos: 1,
  },
  P1: {
    nombre: 'P1 · Con rejilla',
    cambio: 'Antes de cada paso las partículas se ordenan por celdas, y cada una mira solo a nueve.',
    disposicion: 'estructuras',
    carriles: 1,
    hilos: 1,
  },
  P1p: {
    nombre: 'P1′ · Con punteros',
    cambio: 'Cada partícula vive en su propio trozo de memoria, y lo que se ordena son los punteros.',
    disposicion: 'punteros',
    carriles: 1,
    hilos: 1,
  },
  P2: {
    nombre: 'P2 · Sin lo que no se usa',
    cambio: 'Lo que solo necesita el dibujo pasa a otro array, y de cada partícula quedan 20 bytes.',
    disposicion: 'separadas',
    carriles: 1,
    hilos: 1,
  },
  P3: {
    nombre: 'P3 · Un array por campo',
    cambio: 'Las x van juntas, las y también, y cada línea que llega trae dieciséis números útiles.',
    disposicion: 'columnas',
    carriles: 1,
    hilos: 1,
  },
  P4: {
    nombre: 'P4 · Sin saltos',
    cambio: 'Las cuentas se hacen siempre y al final se elige si valen. La memoria queda como en P3.',
    disposicion: 'columnas',
    carriles: 1,
    hilos: 1,
  },
  P5: {
    nombre: 'P5 · Vectorizada por el compilador',
    cambio: 'Las partículas de una celda se calculan a la vez, una en cada carril.',
    disposicion: 'columnas',
    carriles: 16,
    hilos: 1,
  },
  P6: {
    nombre: 'P6 · Con AVX-512 a mano',
    cambio: 'Como P5, con las máscaras escritas en el programa.',
    disposicion: 'columnas',
    carriles: 16,
    hilos: 1,
  },
  P7: {
    nombre: 'P7 · En bloques de dieciséis',
    cambio: 'Dieciséis x, dieciséis y, y así cada campo. Lo de una partícula queda cerca.',
    disposicion: 'bloques',
    carriles: 16,
    hilos: 1,
  },
  P8: {
    nombre: 'P8 · Entre ocho hilos',
    cambio: 'Cada hilo se encarga de una franja de celdas y escribe solo en las suyas.',
    disposicion: 'columnas',
    carriles: 1,
    hilos: 8,
  },
  P9: {
    nombre: 'P9 · Ocho hilos con AVX-512',
    cambio: 'Las franjas de P8, con dieciséis carriles en cada hilo.',
    disposicion: 'columnas',
    carriles: 16,
    hilos: 8,
  },
  P10: {
    nombre: 'P10 · Cada pareja, una vez',
    cambio: 'Lo que una partícula empuja a otra se suma a las dos, y así se hace la mitad de cuentas.',
    disposicion: 'columnas',
    carriles: 1,
    hilos: 1,
  },
} as const satisfies Readonly<Record<string, VersionDeLaCaja>>;

export type IdVersion = keyof typeof VERSIONES;

export const esVersion = (texto: string): texto is IdVersion => Object.hasOwn(VERSIONES, texto);

/** El tramo que le toca al hilo `h` al repartir `total` cosas entre `hilos`, como en `en-paralelo.hpp`. */
export function tramoDelHilo(total: number, h: number, hilos: number): readonly [number, number] {
  return [Math.floor((total * h) / hilos), Math.floor((total * (h + 1)) / hilos)];
}
