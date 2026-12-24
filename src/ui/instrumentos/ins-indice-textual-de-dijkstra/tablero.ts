/**
 * Dónde cae cada momento del programa: en la fila de su línea y en la columna de su vuelta. Con repeticiones no hay dos
 * en la misma casilla. Con saltos no hay más que una columna, y se amontonan.
 */
import type { Estado } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/motor.ts';
import { recorrer } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/programas.ts';
import type { Coordenada, Instante } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/programas.ts';

export interface Columna {
  /** La línea desde la que se ha llamado, si se está dentro de un procedimiento. */
  readonly desde: number | null;
  /** `null` es la de fuera de las repeticiones. */
  readonly vuelta: number | null;
  /** Si ya se ha pasado por ella. */
  readonly vista: boolean;
}

export interface Ficha {
  readonly paso: number;
  /** La gente que hay dentro sin contar en ese momento. */
  readonly faltan: number;
}

export interface Sitio {
  readonly linea: number;
  readonly columna: number;
}

export interface Casilla extends Sitio {
  readonly fichas: readonly Ficha[];
}

export interface Tablero {
  readonly columnas: readonly Columna[];
  /** Las que tienen alguna ficha, en el orden en que se ha llegado a ellas. */
  readonly casillas: readonly Casilla[];
  /** Las fichas que llegan a juntarse en una casilla. Su sitio se guarda desde el principio. */
  readonly monton: number;
  readonly ahora: Sitio | null;
}

/** Lo que va delante de la línea, que es lo que dice la columna. */
const delante = ({ coordenadas }: Instante): readonly Coordenada[] => coordenadas.slice(0, -1);
const numeros = (unas: readonly Coordenada[]): string =>
  unas.map((una) => (una.tipo === 'linea' ? `l${una.linea}` : `v${una.cual}`)).join(' ');

const elMasAlto = (instantes: readonly Instante[]): number => {
  const cuantas = new Map<string, number>();
  for (const { coordenadas } of instantes)
    cuantas.set(numeros(coordenadas), (cuantas.get(numeros(coordenadas)) ?? 0) + 1);
  return Math.max(1, ...cuantas.values());
};

export function tableroDe({ programa, personas, vistos }: Estado): Tablero {
  const instantes = recorrer(programa, personas);
  const todas = new Map(instantes.map((uno) => [numeros(delante(uno)), delante(uno)]));
  const claves = [...todas.keys()];
  const vistas = new Set(vistos.map((uno) => numeros(delante(uno))));
  const casillas = new Map<string, Casilla>();
  let ahora: Sitio | null = null;
  for (const [paso, uno] of vistos.entries()) {
    const sitio = { linea: uno.linea, columna: claves.indexOf(numeros(delante(uno))) };
    const clave = `${sitio.linea}.${sitio.columna}`;
    const ficha = { paso, faltan: uno.variables.dentro - uno.variables.n };
    casillas.set(clave, { ...sitio, fichas: [...(casillas.get(clave)?.fichas ?? []), ficha] });
    ahora = sitio;
  }
  return {
    columnas: [...todas].map(([clave, unas]) => ({
      desde: unas.find((una) => una.tipo === 'linea')?.linea ?? null,
      vuelta: unas.flatMap((una) => (una.tipo === 'vuelta' ? [una.cual] : []))[0] ?? null,
      vista: vistas.has(clave),
    })),
    casillas: [...casillas.values()],
    monton: elMasAlto(instantes),
    ahora,
  };
}

/** La línea de la que viene y a la que ha llegado, si no es la que va detrás. */
export function saltoDe({ vistos }: Estado): { readonly de: number; readonly a: number } | null {
  const [antes, ahora] = [vistos.at(-2), vistos.at(-1)];
  return antes === undefined || ahora === undefined || ahora.linea === antes.linea + 1
    ? null
    : { de: antes.linea, a: ahora.linea };
}
