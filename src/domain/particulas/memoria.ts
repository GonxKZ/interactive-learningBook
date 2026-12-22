/**
 * Dónde está cada byte de una partícula según la versión.
 *
 * Las direcciones se cuentan desde el principio del primer array. Cada array empieza en una línea de caché
 * nueva, salvo las partículas sueltas de P1′, que están donde las pone `malloc`: en glibc, un trozo de
 * 64 bytes ocupa 80, y los 16 primeros son suyos.
 */
export const BYTES_POR_LINEA = 64;

export type Disposicion = 'estructuras' | 'punteros' | 'separadas' | 'columnas' | 'bloques';

/** Lo que guarda un trozo de memoria. `dibujo` es lo que el cálculo no usa: color, edad y lo demás. */
export type Campo = 'puntero' | 'id' | 'x' | 'y' | 'vx' | 'vy' | 'dibujo';

export interface Trozo {
  readonly campo: Campo;
  readonly direccion: number;
  readonly bytes: number;
}

const DE_CALCULO = ['id', 'x', 'y', 'vx', 'vy'] as const satisfies readonly Campo[];
/** En un bloque, las posiciones van delante y el identificador detrás. */
const DE_UN_BLOQUE = ['x', 'y', 'vx', 'vy', 'id'] as const satisfies readonly Campo[];

const hastaLaLinea = (bytes: number): number => Math.ceil(bytes / BYTES_POR_LINEA) * BYTES_POR_LINEA;

const seguidos = (direccion: number): readonly Trozo[] =>
  DE_CALCULO.map((campo, k) => ({ campo, direccion: direccion + 4 * k, bytes: 4 }));

const completa = (direccion: number): readonly Trozo[] => [
  ...seguidos(direccion),
  { campo: 'dibujo', direccion: direccion + 20, bytes: 44 },
];

const BYTES_DE_UN_NODO = 80;
const CABECERA_DE_UN_NODO = 16;
const POR_BLOQUE = 16;
/** Los cinco campos y las dos fuerzas, a una línea cada uno. */
const BYTES_DE_UN_BLOQUE = 7 * BYTES_POR_LINEA;

/** Todos los trozos de la partícula `id` cuando ocupa el sitio `sitio` de un array de `cuantas`. */
export function trozosDe(
  disposicion: Disposicion,
  cuantas: number,
  sitio: number,
  id: number,
): readonly Trozo[] {
  switch (disposicion) {
    case 'estructuras':
      return completa(64 * sitio);
    case 'punteros':
      return [
        { campo: 'puntero', direccion: 8 * sitio, bytes: 8 },
        ...completa(hastaLaLinea(8 * cuantas) + BYTES_DE_UN_NODO * id + CABECERA_DE_UN_NODO),
      ];
    case 'separadas':
      return [
        ...seguidos(20 * sitio),
        { campo: 'dibujo', direccion: hastaLaLinea(20 * cuantas) + 44 * id, bytes: 44 },
      ];
    case 'columnas':
      return DE_CALCULO.map((campo, k) => ({
        campo,
        direccion: hastaLaLinea(4 * cuantas) * k + 4 * sitio,
        bytes: 4,
      }));
    case 'bloques': {
      const carril = sitio % POR_BLOQUE;
      const bloque = (sitio - carril) / POR_BLOQUE;
      return DE_UN_BLOQUE.map((campo, k) => ({
        campo,
        direccion: BYTES_DE_UN_BLOQUE * bloque + BYTES_POR_LINEA * k + 4 * carril,
        bytes: 4,
      }));
    }
  }
}

/** Los campos que hay en la memoria de esa versión, en el orden en que están. */
export const camposDe = (disposicion: Disposicion): readonly Campo[] =>
  trozosDe(disposicion, 1, 0, 0).map(({ campo }) => campo);

/** Los bytes que ocupan todas, contados en líneas enteras. */
export function bytesDeLaMemoria(disposicion: Disposicion, cuantas: number): number {
  switch (disposicion) {
    case 'estructuras':
      return 64 * cuantas;
    case 'punteros':
      return hastaLaLinea(8 * cuantas) + hastaLaLinea(BYTES_DE_UN_NODO * cuantas);
    case 'separadas':
      return hastaLaLinea(20 * cuantas) + hastaLaLinea(44 * cuantas);
    case 'columnas':
      return DE_CALCULO.length * hastaLaLinea(4 * cuantas);
    case 'bloques':
      return Math.ceil(cuantas / POR_BLOQUE) * BYTES_DE_UN_BLOQUE;
  }
}

/** Para saber quién empuja a quién hace falta la posición y, si la hay, seguir el puntero que lleva a ella. */
const LEIDOS: ReadonlySet<Campo> = new Set<Campo>(['puntero', 'x', 'y']);
export const seLee = (campo: Campo): boolean => LEIDOS.has(campo);

export interface Lectura {
  /** Las líneas de caché que hay que traer, por orden de dirección. */
  readonly lineas: readonly number[];
  /** Los bytes de esas líneas que de verdad se leen. */
  readonly bytesUsados: number;
}

/** Lo que hay que traer de la memoria para leer la posición de unas partículas. */
export function lecturaDe(
  disposicion: Disposicion,
  cuantas: number,
  particulas: readonly { readonly sitio: number; readonly id: number }[],
): Lectura {
  const lineas = new Set<number>();
  let bytesUsados = 0;
  for (const { sitio, id } of particulas) {
    for (const { campo, direccion, bytes } of trozosDe(disposicion, cuantas, sitio, id)) {
      if (!seLee(campo)) continue;
      // Ningún campo está partido entre dos líneas: todos empiezan en un múltiplo de su tamaño.
      lineas.add(Math.floor(direccion / BYTES_POR_LINEA));
      bytesUsados += bytes;
    }
  }
  return { lineas: [...lineas].toSorted((a, b) => a - b), bytesUsados };
}
