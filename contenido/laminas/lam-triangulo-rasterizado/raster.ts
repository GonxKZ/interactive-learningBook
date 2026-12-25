/**
 * El triángulo del capítulo, desde sus tres vértices hasta los píxeles que tapa, con las cuentas de su programa
 * (`ejemplos/del-triangulo-al-pixel/cauce`). Lo dibujan esta lámina y la del cauce.
 *
 * La y de la pantalla va hacia arriba, como en OpenGL. Un píxel se nombra por su columna y su fila, y se mira su centro.
 */
export const VERTICES = ['rojo', 'verde', 'azul'] as const;
export type Vertice = (typeof VERTICES)[number];
type PorVertice = Readonly<Record<Vertice, number>>;

/** Los píxeles de la pantalla, a lo ancho y a lo alto. */
export const LADO = 16;

/** El objeto se gira y se aleja un metro, y la cámara está dos más atrás. */
const GIRO = 0.9;
const LEJANIA = 3;
const [CERCA, LEJOS, FOCO] = [1, 10, 2.4];
/** Los tres vértices tal como están en el búfer. La z es cero en los tres. */
export const EN_EL_OBJETO: Readonly<Record<Vertice, readonly [x: number, y: number]>> = {
  rojo: [0, 1],
  verde: [-1, -0.75],
  azul: [1, -0.75],
};

/** Un vértice que ya está en la pantalla: sus píxeles, su profundidad de 0 a 1 y la `w` entre la que se dividió. */
export interface Esquina {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}
/** El rasterizador trabaja con enteros, en 1/256 de píxel. */
const aPixeles = (ndc: number): number => Math.round(((ndc + 1) / 2) * LADO * 256) / 256;

function aLaPantalla([x, y]: readonly [number, number]): Esquina {
  const w = Math.sin(GIRO) * x + LEJANIA;
  const z = (-w * (CERCA + LEJOS) + 2 * CERCA * LEJOS) / (CERCA - LEJOS);
  return {
    x: aPixeles((FOCO * Math.cos(GIRO) * x) / w),
    y: aPixeles((FOCO * y) / w),
    z: (z / w + 1) / 2,
    w,
  };
}
export const ESQUINAS: Readonly<Record<Vertice, Esquina>> = {
  rojo: aLaPantalla(EN_EL_OBJETO.rojo),
  verde: aLaPantalla(EN_EL_OBJETO.verde),
  azul: aLaPantalla(EN_EL_OBJETO.azul),
};

/** La arista de enfrente de cada vértice, en el orden en que dan la vuelta al triángulo. */
export const ENFRENTE: Readonly<Record<Vertice, readonly [de: Vertice, a: Vertice]>> = {
  rojo: ['verde', 'azul'],
  verde: ['azul', 'rojo'],
  azul: ['rojo', 'verde'],
};

/** Positivo si el punto está a la izquierda de la flecha. */
function arista([de, a]: readonly [Vertice, Vertice], x: number, y: number): number {
  const [desde, hasta] = [ESQUINAS[de], ESQUINAS[a]];
  return (hasta.x - desde.x) * (y - desde.y) - (hasta.y - desde.y) * (x - desde.x);
}

/** Las tres cuentas en el centro de un píxel, cada una con el nombre del vértice que tiene enfrente. */
export const cuentasDe = (columna: number, fila: number): PorVertice => ({
  rojo: arista(ENFRENTE.rojo, columna + 0.5, fila + 0.5),
  verde: arista(ENFRENTE.verde, columna + 0.5, fila + 0.5),
  azul: arista(ENFRENTE.azul, columna + 0.5, fila + 0.5),
});

/** El doble de la superficie del triángulo, en píxeles. */
export const DOBLE = arista(ENFRENTE.rojo, ESQUINAS.rojo.x, ESQUINAS.rojo.y);

const enTodas = (eje: 'x' | 'y'): readonly number[] =>
  VERTICES.map((cual) => Math.floor(ESQUINAS[cual][eje]));
type Pixel = readonly [columna: number, fila: number];
/** Los píxeles de las esquinas de la caja que rodea al triángulo. Fuera de ella no se mira ninguno. */
export const CAJA: { readonly desde: Pixel; readonly hasta: Pixel } = {
  desde: [Math.min(...enTodas('x')), Math.min(...enTodas('y'))],
  hasta: [Math.max(...enTodas('x')), Math.max(...enTodas('y'))],
};

/** Un píxel del triángulo antes de tener color. */
export interface Fragmento {
  readonly columna: number;
  readonly fila: number;
  /** Lo que pesa cada vértice en la pantalla. */
  readonly pesos: PorVertice;
  /** Lo mismo después de dividir entre su `w`: es lo que se usa para el color. */
  readonly corregidos: PorVertice;
  readonly z: number;
}

const juntar = (cada: (cual: Vertice) => number): PorVertice => ({
  rojo: cada('rojo'),
  verde: cada('verde'),
  azul: cada('azul'),
});
const sumar = (cada: (cual: Vertice) => number): number =>
  VERTICES.reduce((suma, cual) => suma + cada(cual), 0);

function fragmento(columna: number, fila: number): Fragmento | null {
  const cuentas = cuentasDe(columna, fila);
  // En este triángulo no hay ningún centro justo encima de una arista.
  if (VERTICES.some((cual) => cuentas[cual] <= 0)) return null;
  const pesos = juntar((cual) => cuentas[cual] / DOBLE);
  const entero = sumar((cual) => pesos[cual] / ESQUINAS[cual].w);
  return {
    columna,
    fila,
    pesos,
    corregidos: juntar((cual) => pesos[cual] / ESQUINAS[cual].w / entero),
    z: sumar((cual) => pesos[cual] * ESQUINAS[cual].z),
  };
}

const hasta = (desde: number, ultimo: number): readonly number[] =>
  Array.from({ length: ultimo - desde + 1 }, (_, i) => desde + i);
/** Los de la caja, por filas y de abajo arriba: el orden en que los mira el programa. */
export const EN_LA_CAJA: readonly Pixel[] = hasta(CAJA.desde[1], CAJA.hasta[1]).flatMap((fila) =>
  hasta(CAJA.desde[0], CAJA.hasta[0]).map((columna): Pixel => [columna, fila]),
);
/** Los que tapa el triángulo, en ese orden. */
export const FRAGMENTOS: readonly Fragmento[] = EN_LA_CAJA.flatMap(
  ([columna, fila]) => fragmento(columna, fila) ?? [],
);
