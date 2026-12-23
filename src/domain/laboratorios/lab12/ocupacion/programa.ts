/** Los kernels que se pueden poner en la mesa `ocupacion`: todos están compilados y medidos en la GPU del libro. */
import { COMPILADOS } from './compilados.ts';
import { ADA, repartir } from './almacen.ts';
import type { Reparto } from './almacen.ts';
import type { Encargo, Trabajo } from './turnos.ts';

export interface Programa {
  /**
   * `cadenas`: cada hilo lleva unas cuantas cuentas independientes, y en cada una hay que esperar al resultado
   * anterior. `tesela`: cada hilo calcula una tesela de un producto de matrices, y la guarda en sus registros.
   */
  readonly nombre: 'cadenas' | 'tesela';
  /** Cuántas cadenas, o el lado de la tesela. */
  readonly tamano: number;
  /** Los registros que se le permiten al compilador, si se le ha puesto un tope. */
  readonly tope: number | null;
}

/** Lo que ha hecho el compilador con un kernel. */
export interface Compilado {
  /** Registros de cada hilo. */
  readonly registros: number;
  /** Resultados que no caben en ellos y van y vienen de la memoria en cada paso, por término medio. */
  readonly derramados: number;
}

const cadenas = (tamano: number): Programa => ({ nombre: 'cadenas', tamano, tope: null });
const tesela = (tamano: number, tope: number | null = null): Programa => ({ nombre: 'tesela', tamano, tope });

export const PROGRAMAS: readonly [Programa, ...Programa[]] = [
  cadenas(1),
  cadenas(2),
  cadenas(4),
  cadenas(8),
  tesela(4),
  tesela(4, 40),
  tesela(6),
  tesela(6, 40),
  tesela(8),
  tesela(8, 64),
  tesela(12),
];

export const HILOS_POR_BLOQUE = 128;
/** Los bloques que se le pueden mandar a un SM en la mesa. */
export const BLOQUES = 12;
export const MAS_REGISTROS = 255;
/** Cuentas que hace cada hilo, las mismas en todos los programas de cada clase. */
const CUENTAS: Readonly<Record<Programa['nombre'], number>> = { cadenas: 64, tesela: 576 };
/** Memoria compartida de cada bloque, en bytes: las filas de A y de B que se están multiplicando. */
const COMPARTIDA: Readonly<Record<Programa['nombre'], number>> = { cadenas: 0, tesela: 4096 };

export const claveDe = ({ nombre, tamano, tope }: Programa): string =>
  [nombre, tamano, ...(tope === null ? [] : [tope])].join('-');

export const existe = (programa: Programa): boolean =>
  PROGRAMAS.some((uno) => claveDe(uno) === claveDe(programa));

export function compilado(programa: Programa): Compilado {
  const suyo = COMPILADOS[claveDe(programa)];
  if (suyo === undefined) throw new RangeError(`«${claveDe(programa)}» no está compilado`);
  return suyo;
}

export function trabajoDe(programa: Programa): Trabajo {
  const { nombre, tamano } = programa;
  const filas = nombre === 'cadenas' ? 1 : tamano;
  return {
    filas,
    columnas: tamano,
    lee: nombre === 'tesela',
    derramados: Math.round(compilado(programa).derramados),
    pasos: CUENTAS[nombre] / (filas * tamano),
  };
}

export const compartidaDe = ({ nombre }: Programa): number => COMPARTIDA[nombre];

/** Cómo se reparte el SM de la máquina del libro entre los bloques de un programa. */
export const repartoDe = (programa: Programa, registros: number): Reparto =>
  repartir({ registros, hilosPorBloque: HILOS_POR_BLOQUE, compartida: compartidaDe(programa) }, ADA);

export const encargoDe = (programa: Programa, registros: number, bloques: number): Encargo => ({
  trabajo: trabajoDe(programa),
  bloques,
  caben: repartoDe(programa, registros).bloques,
});
