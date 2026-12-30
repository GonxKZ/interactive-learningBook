/**
 * Lo que hay que leer para traducir una dirección dentro de una máquina virtual.
 *
 * Es una cuadrícula. Cada fila es una dirección «física» que hace falta: la de cada tabla del invitado y, al final,
 * la del dato. Las primeras columnas son las tablas del hipervisor que hay que bajar para saber en qué marco está, y
 * la última, la lectura que quería hacer el invitado. La fila del dato no la tiene.
 */

export interface Configuracion {
  /** Niveles de las tablas del invitado. */
  readonly invitado: number;
  /** Niveles de las tablas del hipervisor. Con 0 no hay hipervisor. */
  readonly anfitrion: number;
  /** Qué recuerda el procesador de una traducción a la siguiente. */
  readonly guarda: Guarda;
  /**
   * Las páginas que vienen después de la primera, cada una con el nivel del invitado en el que se separa de la
   * anterior. Con cuatro niveles, un 4 es la página de al lado y un 1 es la que no comparte ninguna tabla salvo la raíz.
   */
  readonly separadas: readonly number[];
}

export interface Guarda {
  /** En qué marco está cada página «física» ya traducida. */
  readonly fisicas: boolean;
  /** En qué página «física» está cada tabla del invitado a la que ya se ha llegado. */
  readonly tablas: boolean;
}

export type Celda = 'pendiente' | 'leida' | 'ahorrada';

/** Un camino por las tablas del invitado: las líneas que se han tomado desde la raíz. */
export type Camino = readonly number[];

export interface Estado {
  readonly invitado: number;
  readonly anfitrion: number;
  readonly guarda: Guarda;
  readonly paginas: readonly Camino[];
  /** Qué página se está traduciendo, desde 0. */
  readonly cual: number;
  readonly celdas: readonly (readonly Celda[])[];
  /** Lecturas de cada página que se ha empezado. */
  readonly lecturas: readonly number[];
  /** Tablas y datos en el orden en que han ido apareciendo. El lugar decide su página «física» y su marco. */
  readonly vistas: readonly string[];
  readonly fisicas: readonly number[];
  readonly tablas: readonly string[];
}

const PRIMERA = [170, 341, 170, 344, 97] as const;

export const clave = (camino: Camino): string => camino.join('/');

/** Las líneas de una página que se separa de otra en ese nivel. De ahí para abajo cambia todo. */
const separar = (camino: Camino, nivel: number): Camino =>
  camino.map((linea, lugar) => (lugar + 1 < nivel ? linea : (linea + 1) % 512));

export function paginasDe({ invitado, separadas }: Configuracion): readonly Camino[] {
  const paginas: Camino[] = [PRIMERA.slice(0, invitado)];
  for (const nivel of separadas) paginas.push(separar(paginas.at(-1) ?? [], nivel));
  return paginas;
}

/** El camino hasta lo que pide una fila: con 0 líneas, la raíz; con todas, el dato. */
export const caminoDeFila = ({ paginas, cual }: Estado, fila: number): Camino =>
  (paginas[cual] ?? []).slice(0, fila);

/** Los números no guardan ningún orden, como en una máquina que lleva un rato en marcha, y no se repiten. */
const FISICAS = 256;
export const fisicaDe = ({ vistas }: Pick<Estado, 'vistas'>, camino: Camino): number =>
  (37 + 57 * vistas.indexOf(clave(camino))) % FISICAS;
export const marcoDe = (fisica: number): number => (11 + 91 * fisica) % FISICAS;

/** La línea que se toma en cada tabla del hipervisor. Las de arriba son la 0 porque el invitado es pequeño. */
export const lineaDelAnfitrion = (fisica: number, nivel: number, niveles: number): number =>
  Math.floor(fisica / 512 ** (niveles - 1 - nivel)) % 512;

export const esLaDelDato = ({ invitado }: Estado, fila: number): boolean => fila === invitado;

/** Cuántas columnas tiene una fila: las tablas del hipervisor y, si no es la del dato, la del invitado. */
export const columnasDe = (estado: Estado, fila: number): number =>
  estado.anfitrion + (esLaDelDato(estado, fila) ? 0 : 1);

export interface Lugar {
  readonly fila: number;
  readonly columna: number;
}

/** La próxima casilla que hay que leer, o `null` si la página ya está traducida. */
export function loQueToca({ celdas }: Estado): Lugar | null {
  for (const [fila, columnas] of celdas.entries()) {
    const columna = columnas.indexOf('pendiente');
    if (columna >= 0) return { fila, columna };
  }
  return null;
}

export const cuantas = ({ celdas }: Estado, clase: Celda): number =>
  celdas.flat().filter((celda) => celda === clase).length;

export const quedanPaginas = ({ paginas, cual }: Estado): boolean => cual + 1 < paginas.length;

/** Lo que cuesta sin nada guardado. */
export const sinGuardarNada = ({ invitado, anfitrion }: Pick<Estado, 'invitado' | 'anfitrion'>): number =>
  (invitado + 1) * (anfitrion + 1) - 1;
