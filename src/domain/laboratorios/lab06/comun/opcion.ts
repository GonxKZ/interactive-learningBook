/**
 * Lo que ocupa un `Option` de Rust y cómo escribe la ausencia de valor.
 *
 * Si el tipo tiene combinaciones de bits que nunca usa, `rustc` escribe `None` con una de ellas y no
 * gasta nada. Si las usa todas, pone delante una marca del tamaño de la alineación, que a su vez deja
 * libres casi todos sus valores para otro `Option`. El lenguaje solo promete lo primero para unos
 * cuantos tipos, como las referencias; lo demás es lo que se ha medido en `rustc` 1.98.1.
 */
export const ESCALARES_DE_RUST = [
  'u8',
  'u32',
  'i32',
  'u64',
  'f64',
  'bool',
  'char',
  '&u8',
  'NonZeroU32',
] as const;
export type EscalarDeRust = (typeof ESCALARES_DE_RUST)[number];

export type TipoDeValor = EscalarDeRust | { readonly opcion: TipoDeValor };

/** Un trozo del valor en el que caben más valores de los que se usan. */
interface Hueco {
  readonly octetos: number;
  /** El primero de los que se usan. Los demás van detrás y, después del mayor posible, vuelve el cero. */
  readonly desde: bigint;
  readonly usados: bigint;
}

/** Lo que se escribe al principio del valor para decir que no hay nada. */
export interface Marca {
  readonly octetos: number;
  readonly valor: bigint;
}

export interface DisposicionDeValor {
  readonly tamano: number;
  readonly alineacion: number;
  /** En qué byte empieza el dato. Solo cambia si delante hay una marca. */
  readonly dato: number;
  /** Nulo si el tipo no es un `Option`. */
  readonly ninguno: Marca | null;
  readonly hueco: Hueco;
}

const ESCALARES: Readonly<
  Record<EscalarDeRust, { readonly octetos: number; readonly desde?: bigint; readonly usados?: bigint }>
> = {
  u8: { octetos: 1 },
  u32: { octetos: 4 },
  i32: { octetos: 4 },
  u64: { octetos: 8 },
  f64: { octetos: 8 },
  bool: { octetos: 1, usados: 2n },
  char: { octetos: 4, usados: 0x110000n },
  '&u8': { octetos: 8, desde: 1n, usados: (1n << 64n) - 1n },
  NonZeroU32: { octetos: 4, desde: 1n, usados: (1n << 32n) - 1n },
};

const cuantosCaben = (octetos: number): bigint => 1n << BigInt(8 * octetos);

/**
 * Reserva un valor de los que sobran. Los candidatos son el de antes del primero y el de después del
 * último, y gana el que, leído con signo, está más cerca del cero; si empatan, el negativo. La excepción
 * es lo que solo vale cero o uno, como un `bool` o una marca recién puesta: ahí `None` es un dos.
 */
function reservar({ octetos, desde, usados }: Hueco): readonly [Marca, Hueco] | null {
  const caben = cuantosCaben(octetos);
  if (usados === caben) return null;
  const antes = BigInt.asUintN(8 * octetos, desde - 1n);
  const despues = BigInt.asUintN(8 * octetos, desde + usados);
  const lejos = (valor: bigint): bigint => {
    const conSigno = BigInt.asIntN(8 * octetos, valor);
    return conSigno < 0n ? -conSigno : conSigno;
  };
  const esCeroOUno = desde === 0n && usados === 2n;
  const valor = esCeroOUno || lejos(despues) < lejos(antes) ? despues : antes;
  return [
    { octetos, valor },
    { octetos, desde: valor === antes ? antes : desde, usados: usados + 1n },
  ];
}

export function disponerValor(tipo: TipoDeValor): DisposicionDeValor {
  if (typeof tipo === 'string') {
    const { octetos, desde = 0n, usados = cuantosCaben(octetos) } = ESCALARES[tipo];
    return {
      tamano: octetos,
      alineacion: octetos,
      dato: 0,
      ninguno: null,
      hueco: { octetos, desde, usados },
    };
  }
  const dentro = disponerValor(tipo.opcion);
  const reserva = reservar(dentro.hueco);
  if (reserva !== null) {
    const [ninguno, hueco] = reserva;
    return { ...dentro, ninguno, hueco };
  }
  const { alineacion } = dentro;
  return {
    tamano: dentro.tamano + alineacion,
    alineacion,
    dato: alineacion + dentro.dato,
    ninguno: { octetos: alineacion, valor: 0n },
    hueco: { octetos: alineacion, desde: 0n, usados: 2n },
  };
}

/** `Option<Option<u32>>`. */
export const escribirTipo = (tipo: TipoDeValor): string =>
  typeof tipo === 'string' ? tipo : `Option<${escribirTipo(tipo.opcion)}>`;
