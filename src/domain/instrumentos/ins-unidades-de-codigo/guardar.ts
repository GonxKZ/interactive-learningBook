/**
 * Cómo guardan un texto Java, CPython y Rust. Cada uno elige sus bytes, cuenta la longitud a su manera, y lo que pasa
 * al cortar sale de esas dos cosas. Los números de varios bytes van con el menos importante delante, como en x86.
 */
export const LENGUAJES = ['java', 'python', 'rust'] as const;
export type Lenguaje = (typeof LENGUAJES)[number];

/** Un punto de código, guardado. */
export interface Letra {
  readonly punto: number;
  /** Cuántas posiciones hay delante, contando como cuenta el lenguaje. */
  readonly posicion: number;
  /** Los bytes de cada una de las posiciones que ocupa. */
  readonly unidades: readonly (readonly number[])[];
}

export interface Guardado {
  /** Los bytes de cada posición. Son los mismos en todo el texto. */
  readonly ancho: 1 | 2 | 4;
  readonly letras: readonly Letra[];
  /** Lo que contesta `length()`, `len` o `len()`. */
  readonly longitud: number;
  /** Los que ocupan las letras. */
  readonly bytes: number;
  /** Con las cabeceras y todo lo demás. */
  readonly total: number;
}

export interface Corte {
  /** Cuántas letras quedan enteras. */
  readonly enteras: number;
  /** Qué letra ha quedado a medias, si el corte cae dentro de una. */
  readonly partida: number | null;
  /** Se han pedido más posiciones de las que tiene. */
  readonly deMas: boolean;
}

export const puntosDe = (texto: string): readonly number[] =>
  Array.from(texto, (letra) => letra.codePointAt(0) ?? 0);

const enBytes = (numero: number, cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, lugar) => (numero >>> (8 * lugar)) & 0xff);

/** Un par sustituto: diez bits en cada mitad, después de restar los que ya caben en 16. */
const enPar = (punto: number): readonly number[] => {
  const resto = punto - 0x1_0000;
  return [0xd800 + (resto >>> 10), 0xdc00 + (resto & 0x3ff)];
};

/** El primer byte dice cuántos son, y cada uno de los otros lleva seis bits. */
function enUtf8(punto: number): readonly number[] {
  if (punto < 0x80) return [punto];
  const cuantos = punto < 0x800 ? 2 : punto < 0x1_0000 ? 3 : 4;
  const marca = (0xf00 >>> cuantos) & 0xff;
  return Array.from({ length: cuantos }, (_, lugar) => {
    const bits = punto >>> (6 * (cuantos - 1 - lugar));
    return lugar === 0 ? marca | bits : 0x80 | (bits & 0x3f);
  });
}

const mayor = (puntos: readonly number[]): number => Math.max(0, ...puntos);

export const esAscii = (puntos: readonly number[]): boolean => mayor(puntos) < 0x80;

/**
 * Los textos de una sola letra de Latin-1 vienen hechos en CPython. Si la letra no es ASCII, llevan además su versión en
 * UTF-8, que son dos bytes y un cero.
 */
export const traeSuUtf8 = (puntos: readonly number[]): boolean =>
  puntos.length === 1 && !esAscii(puntos) && mayor(puntos) < 0x100;

interface Manera {
  readonly ancho: (puntos: readonly number[]) => Guardado['ancho'];
  readonly unidades: (punto: number, ancho: number) => Letra['unidades'];
  readonly total: (bytes: number, puntos: readonly number[], ancho: number) => number;
}

const MANERAS: Readonly<Record<Lenguaje, Manera>> = {
  java: {
    ancho: (puntos) => (mayor(puntos) < 0x100 ? 1 : 2),
    unidades: (punto, ancho) =>
      (punto < 0x1_0000 ? [punto] : enPar(punto)).map((unidad) => enBytes(unidad, ancho)),
    // El `String` son 24 bytes, y el array empieza con 16 y se redondea a un múltiplo de 8.
    total: (bytes) => 24 + 8 * Math.ceil((16 + bytes) / 8),
  },
  python: {
    ancho: (puntos) => (mayor(puntos) < 0x100 ? 1 : mayor(puntos) < 0x1_0000 ? 2 : 4),
    unidades: (punto, ancho) => [enBytes(punto, ancho)],
    // La cabecera es más corta si todo es ASCII, y al final va un cero tan ancho como una letra.
    total: (bytes, puntos, ancho) =>
      (esAscii(puntos) ? 40 : 56) + bytes + ancho + (traeSuUtf8(puntos) ? 3 : 0),
  },
  rust: {
    ancho: () => 1,
    unidades: (punto) => enUtf8(punto).map((byte) => [byte]),
    // La dirección, la capacidad y la longitud.
    total: (bytes) => 24 + bytes,
  },
};

export function guardar(lenguaje: Lenguaje, puntos: readonly number[]): Guardado {
  const { ancho: anchoDe, unidades: unidadesDe, total } = MANERAS[lenguaje];
  const ancho = anchoDe(puntos);
  const letras: Letra[] = [];
  let longitud = 0;
  for (const punto of puntos) {
    const unidades = unidadesDe(punto, ancho);
    letras.push({ punto, posicion: longitud, unidades });
    longitud += unidades.length;
  }
  const bytes = longitud * ancho;
  return { ancho, letras, longitud, bytes, total: total(bytes, puntos, ancho) };
}

/** Lo que queda al pedir las primeras `hasta` posiciones. */
export function cortar({ letras, longitud }: Pick<Guardado, 'letras' | 'longitud'>, hasta: number): Corte {
  const enteras = letras.filter(({ posicion, unidades }) => posicion + unidades.length <= hasta).length;
  const siguiente = letras[enteras];
  return {
    enteras,
    partida: siguiente !== undefined && siguiente.posicion < hasta ? enteras : null,
    deMas: hasta > longitud,
  };
}

/** Si el programa se para. Java parte una letra sin decir nada, y Python da las que haya aunque se le pidan más. */
export const sePara = (lenguaje: Lenguaje, { partida, deMas }: Corte): boolean =>
  (lenguaje === 'rust' && partida !== null) || (lenguaje !== 'python' && deMas);
