/** Los componentes que puede tener una entidad y lo que ocupan. */

export const COMPONENTES = ['posicion', 'velocidad', 'vida', 'dibujo', 'veneno'] as const;
export type Componente = (typeof COMPONENTES)[number];

/** Bytes de cada uno. El dibujo es el que crece en las escenas que lo piden. */
export type Medidas = Readonly<Record<Componente, number>>;

export const medidas = (bytesDeDibujo: number): Medidas => ({
  posicion: 8,
  velocidad: 8,
  vida: 4,
  dibujo: bytesDeDibujo,
  veneno: 4,
});

export const BYTES_POR_LINEA = 64;

/** Un trozo de un array que se lee o se escribe: qué elemento y de qué tamaño son. */
export interface Toque {
  readonly array: string;
  readonly lugar: number;
  readonly bytes: number;
}

/**
 * Las líneas de caché distintas de unos cuantos toques. Cada array empieza al principio de una línea. Un
 * elemento no se parte entre dos, porque todas las medidas dividen a 64.
 */
export const lineasDe = (toques: readonly Toque[]): ReadonlySet<string> =>
  new Set(
    toques.map(({ array, lugar, bytes }) => `${array}:${Math.floor((lugar * bytes) / BYTES_POR_LINEA)}`),
  );

/** Lo que una operación hace en la memoria de una de las dos maneras de guardar. */
export interface Movimiento {
  /** Componentes que ya estaban en un sitio y pasan a otro, y cuánto ocupan entre todos. */
  readonly copias: number;
  readonly bytes: number;
  readonly toques: readonly Toque[];
}

export const NADA: Movimiento = { copias: 0, bytes: 0, toques: [] };

export const sumar = (...varios: readonly Movimiento[]): Movimiento => ({
  copias: varios.reduce((suma, { copias }) => suma + copias, 0),
  bytes: varios.reduce((suma, { bytes }) => suma + bytes, 0),
  toques: varios.flatMap(({ toques }) => toques),
});

/** Los componentes de una combinación, siempre en el mismo orden. */
export const ordenar = (cuales: Iterable<Componente>): readonly Componente[] => {
  const pedidos = new Set(cuales);
  return COMPONENTES.filter((uno) => pedidos.has(uno));
};
