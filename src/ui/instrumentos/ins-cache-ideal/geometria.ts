/** Dónde cae cada línea en su matriz y qué trozo se acaba de tocar. Todo sale del estado: aquí solo se junta. */
import type { Estado } from '#dominio/instrumentos/ins-cache-ideal/estado.ts';
import {
  LADO,
  LINEAS_DE_CADA_UNA,
  matrizDe,
  ordenDe,
  POR_LINEA,
  POR_PASO,
} from '#dominio/instrumentos/ins-cache-ideal/producto.ts';
import type { Matriz, Multiplicacion } from '#dominio/instrumentos/ins-cache-ideal/producto.ts';

/** En números de la matriz, contando desde la esquina de arriba a la izquierda. */
export interface Trozo {
  readonly fila: number;
  readonly columna: number;
  readonly alto: number;
  readonly ancho: number;
}

/** Los huecos de la caché por orden, con la línea que hay en cada uno. */
export const huecos = ({ cache }: Estado): readonly (number | null)[] =>
  cache.niveles[0].conjuntos.flatMap(({ vias }) => vias.map((via) => via?.etiqueta ?? null));

/** El sitio de una línea en su matriz: ocho números seguidos de una fila. */
export function trozoDeLinea(linea: number): Trozo {
  const suya = linea % LINEAS_DE_CADA_UNA;
  const porFila = LADO / POR_LINEA;
  return {
    fila: Math.floor(suya / porFila),
    columna: (suya % porFila) * POR_LINEA,
    alto: 1,
    ancho: POR_LINEA,
  };
}

/** Las líneas de una matriz que están ahora en la caché. */
export const lineasDentro = (estado: Estado, matriz: Matriz): readonly number[] =>
  huecos(estado)
    .filter((linea) => linea !== null)
    .filter((linea) => matrizDe(linea) === matriz)
    .toSorted((una, otra) => una - otra);

const SITIO: Readonly<Record<Matriz, (una: Multiplicacion) => readonly [number, number]>> = {
  a: ({ i, k }) => [i, k],
  b: ({ j, k }) => [k, j],
  c: ({ i, j }) => [i, j],
};

/** Lo que se ha tocado de una matriz en el último paso, o `null` si no se ha dado ninguno. */
export function loTocado({ tesela, hechas }: Estado, matriz: Matriz): Trozo | null {
  if (hechas === 0) return null;
  const sitios = ordenDe(tesela)
    .slice(hechas - POR_PASO, hechas)
    .map(SITIO[matriz]);
  const filas = sitios.map(([fila]) => fila);
  const columnas = sitios.map(([, columna]) => columna);
  const [fila, columna] = [Math.min(...filas), Math.min(...columnas)];
  return {
    fila,
    columna,
    alto: Math.max(...filas) - fila + 1,
    ancho: Math.max(...columnas) - columna + 1,
  };
}

/** Las rayas que separan las teselas, como una sola línea de SVG. */
export function rayas(tesela: number): string {
  const cortes = Array.from({ length: LADO / tesela - 1 }, (_, i) => (i + 1) * tesela);
  return cortes.map((corte) => `M${corte} 0V${LADO}M0 ${corte}H${LADO}`).join('');
}
