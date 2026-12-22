/**
 * Dónde está cada byte de una partícula según la versión.
 *
 * P3 y las siguientes piden que cada array empiece en una línea de caché. Las anteriores usan `std::vector` tal
 * cual, y `malloc` solo promete múltiplos de 16. Por eso las direcciones se cuentan desde el principio de la
 * línea en la que empieza el primer array, y no desde el array.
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

/** Los bytes de su línea en los que puede empezar un array que se pide a `malloc`. */
export const PRINCIPIOS = [0, 16, 32, 48] as const;
export type Principio = (typeof PRINCIPIOS)[number];

/**
 * Con glibc, el de un array de más de 128 KiB en un programa recién empezado: lo pide aparte, y delante quedan 16
 * bytes en su página. Uno más pequeño puede empezar en cualquiera de los cuatro.
 */
export const PRINCIPIO_HABITUAL: Principio = 16;

export interface Memoria {
  readonly disposicion: Disposicion;
  readonly cuantas: number;
  /**
   * Dónde empieza cada array dentro de su línea. Las versiones que piden líneas enteras no lo miran. Los dos de P2
   * empiezan aquí en el mismo byte, aunque `malloc` puede darle a cada uno el suyo.
   */
  readonly principio: Principio;
}

/** Si la versión usa `std::vector` tal cual, y sus arrays empiezan donde los ponga `malloc`. */
export const empiezaDondeSea = (disposicion: Disposicion): boolean =>
  disposicion === 'estructuras' || disposicion === 'punteros' || disposicion === 'separadas';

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

/**
 * Lo que avanza `malloc` de un trozo al siguiente: lo pedido y 8 bytes en los que apunta el tamaño, todo
 * redondeado a un múltiplo de 16. De una partícula de 64 a la siguiente hay 80.
 */
const pasoDeMalloc = (bytes: number): number => Math.max(32, Math.ceil((bytes + 8) / 16) * 16);
const BYTES_DE_UNA_PARTICULA = 64;

const POR_BLOQUE = 16;
/** Los cinco campos y las dos fuerzas, a una línea cada uno. */
const BYTES_DE_UN_BLOQUE = 7 * BYTES_POR_LINEA;

/** Dónde va la primera partícula suelta de P1′, si `malloc` pone cada una detrás de la anterior. */
const primeraSuelta = (cuantas: number, principio: number): number => principio + pasoDeMalloc(8 * cuantas);

/** Todos los trozos de la partícula `id` cuando ocupa el sitio `sitio` del array. */
export function trozosDe(
  { disposicion, cuantas, principio }: Memoria,
  sitio: number,
  id: number,
): readonly Trozo[] {
  switch (disposicion) {
    case 'estructuras':
      return completa(principio + BYTES_DE_UNA_PARTICULA * sitio);
    case 'punteros':
      return [
        { campo: 'puntero', direccion: principio + 8 * sitio, bytes: 8 },
        ...completa(primeraSuelta(cuantas, principio) + pasoDeMalloc(BYTES_DE_UNA_PARTICULA) * id),
      ];
    case 'separadas':
      return [
        ...seguidos(principio + 20 * sitio),
        {
          campo: 'dibujo',
          direccion: hastaLaLinea(principio + 20 * cuantas) + principio + 44 * id,
          bytes: 44,
        },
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
  trozosDe({ disposicion, cuantas: 1, principio: 0 }, 0, 0).map(({ campo }) => campo);

/**
 * Los bytes que ocupan las partículas, contados en líneas enteras. No están ni la segunda copia, a la que se
 * ordenan, ni los arrays de las fuerzas. En los bloques sí van las fuerzas, porque están dentro de cada uno.
 */
export function bytesDeLasParticulas({ disposicion, cuantas, principio }: Memoria): number {
  switch (disposicion) {
    case 'estructuras':
      return hastaLaLinea(principio + BYTES_DE_UNA_PARTICULA * cuantas);
    case 'punteros':
      return hastaLaLinea(
        primeraSuelta(cuantas, principio) +
          pasoDeMalloc(BYTES_DE_UNA_PARTICULA) * (cuantas - 1) +
          BYTES_DE_UNA_PARTICULA,
      );
    case 'separadas':
      return hastaLaLinea(principio + 20 * cuantas) + hastaLaLinea(principio + 44 * cuantas);
    case 'columnas':
      return DE_CALCULO.length * hastaLaLinea(4 * cuantas);
    case 'bloques':
      return Math.ceil(cuantas / POR_BLOQUE) * BYTES_DE_UN_BLOQUE;
  }
}

/** Las líneas de caché en las que hay algún byte de esos trozos, por orden de dirección. */
export function lineasDe(trozos: readonly Trozo[]): readonly number[] {
  const lineas = new Set<number>();
  for (const { direccion, bytes } of trozos) {
    lineas.add(Math.floor(direccion / BYTES_POR_LINEA));
    lineas.add(Math.floor((direccion + bytes - 1) / BYTES_POR_LINEA));
  }
  return [...lineas].toSorted((a, b) => a - b);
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

/** Lo que hay que traer de la memoria para leer la posición de unas partículas, cada una una sola vez. */
export function lecturaDe(
  memoria: Memoria,
  particulas: readonly { readonly sitio: number; readonly id: number }[],
): Lectura {
  const leidos = particulas.flatMap(({ sitio, id }) =>
    trozosDe(memoria, sitio, id).filter(({ campo }) => seLee(campo)),
  );
  return { lineas: lineasDe(leidos), bytesUsados: leidos.reduce((suma, { bytes }) => suma + bytes, 0) };
}
