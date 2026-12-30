/**
 * Lo que puede pasarles a las dos celdas, paso a paso.
 *
 * Las tensiones van de 0 a 1 y se escriben en voltios, los 1,5 de una DDR3. Tres números son nuestros, para que las
 * cuentas salgan a mano: en la línea de bit cabe cuatro veces lo que en el condensador, la celda pierde un tercio de su
 * carga cada 64 ms, y a los 15 ns de abrir la fila va por el 70 %. Las obras que cita la lámina no dan ninguno de los
 * tres. Los nanosegundos sí son suyos.
 */

/** La celda de seis transistores. */
export interface EstadoDeSeis {
  /** La tensión de los dos lados del anillo: con un 1, el primero está arriba, y con un 0, el segundo. */
  readonly anillo: readonly [suyo: number, contrario: number];
  /** La de sus dos líneas de bit, en el mismo orden. */
  readonly lineas: readonly [suya: number, contraria: number];
  readonly abierta: boolean;
  /** El bit que se ha leído, en cuanto una de sus líneas ha bajado lo bastante. */
  readonly dice: '0' | '1' | null;
}

export interface EstadoDeCelda {
  /** Lo lleno que está el condensador, que es también su tensión. */
  readonly carga: number;
  /** Lo que pone en su letrero cuando está cambiando y no se sabe por dónde va. */
  readonly vaHacia: 'sube' | 'baja' | null;
  /** Tensión de la línea de bit. */
  readonly bit: number;
  /** Si la línea de palabra está arriba. */
  readonly abierta: boolean;
  /** Si está arriba la de la fila de al lado. */
  readonly vecina: boolean;
  readonly precarga: boolean;
  /** Si se mira cuánto se ha apartado la línea de la mitad. */
  readonly compara: boolean;
  readonly amplifica: boolean;
  /** El bit que llega de fuera para escribirlo. */
  readonly llega: '0' | '1' | null;
  /**
   * Dónde está cada mota de carga, una letra por mota: `d`, dentro del condensador; `l`, en la línea de bit; `p`,
   * perdida por el transistor; `s`, ya en el silicio, y `a`, en el amplificador, de donde sale la carga nueva.
   */
  readonly motas: string;
  /** Cuánto ha pasado, en uno o dos renglones. */
  readonly cuando: readonly string[];
  readonly corriente: boolean;
  readonly seis: EstadoDeSeis;
}

const UN_1: EstadoDeSeis = { anillo: [1, 0], lineas: [0, 0], abierta: false, dice: null };

export const REPOSO: EstadoDeCelda = {
  carga: 1,
  vaHacia: null,
  bit: 0.5,
  abierta: false,
  vecina: false,
  precarga: false,
  compara: false,
  amplifica: false,
  llega: null,
  motas: 'ddddddddaaa',
  cuando: [],
  corriente: true,
  seis: UN_1,
};

/** Lo que cabe en la línea de bit, en veces lo que cabe en el condensador. */
const CABLE = 4;
/** Lo que le queda a la celda de una carga al cabo de 64 ms. */
const QUEDA = 2 / 3;

/** La tensión a la que se quedan el condensador y la línea al juntarse: la carga de los dos, repartida entre los dos. */
export const repartir = (carga: number, bit = 0.5): number => (carga + CABLE * bit) / (1 + CABLE);

const juntos = (carga: number, bit?: number): Pick<EstadoDeCelda, 'abierta' | 'carga' | 'bit'> => {
  const tension = repartir(carga, bit);
  return { abierta: true, carga: tension, bit: tension };
};

/** De cada paso se escribe solo lo que cambia respecto al anterior. */
const seguidos = (...cambios: readonly Partial<EstadoDeCelda>[]): readonly EstadoDeCelda[] =>
  cambios.reduce<readonly EstadoDeCelda[]>(
    (pasos, cambio) => [...pasos, { ...(pasos.at(-1) ?? REPOSO), ...cambio }],
    [],
  );

const RECIEN_ESCRITA = { cuando: ['recién', 'escrita'] } as const;
const A_LOS_64_MS = { carga: QUEDA, motas: 'pppdddddaaa', cuando: ['64 ms', 'después'] } as const;
/** Por dónde va el condensador cuando el bit ya se puede usar. Va por detrás de la línea. */
const A_LOS_15_NS = 0.7;
/** El amplificador ha decidido y empuja: a los 15 ns la línea va por el 90 %, y el condensador la sigue. */
const DECIDE_1 = {
  compara: false,
  amplifica: true,
  bit: 0.9,
  carga: A_LOS_15_NS,
  vaHacia: 'sube',
  motas: 'llddddddaaa',
} as const;
const DECIDE_0 = { compara: false, amplifica: true, bit: 0.1, vaHacia: 'baja' } as const;
/** Ha acabado de empujar hacia el 0 y ha vaciado el condensador. */
const UN_0_ESCRITO = { compara: false, amplifica: true, bit: 0, carga: 0, vaHacia: null } as const;
/** De un condensador lleno sale a la línea un 40 %, tres motas de las ocho. */
const SALEN_TRES = 'llldddddaaa';
const TODA_FUERA = 'aaaaaaaaaaa';

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  leer: seguidos(
    { precarga: true },
    { precarga: false, abierta: true },
    { ...juntos(1), motas: SALEN_TRES },
    { compara: true },
    { ...DECIDE_1, cuando: ['a los', '15 ns'] },
    { bit: 1, carga: 1, vaHacia: null, motas: REPOSO.motas, cuando: ['a los', '35 ns'] },
    { abierta: false },
    { amplifica: false, precarga: true, bit: 0.5, cuando: ['a los', '50 ns'] },
  ),
  'leer-un-cero': seguidos(
    { precarga: true, carga: 0, motas: 'lllaaaaaaaa' },
    { precarga: false, ...juntos(0), motas: 'dddaaaaaaaa' },
    { compara: true },
    { ...DECIDE_0, carga: 0.25, motas: 'lddaaaaaaaa', cuando: ['a los', '15 ns'] },
    { ...UN_0_ESCRITO, motas: TODA_FUERA, cuando: ['a los', '35 ns'] },
    { abierta: false },
  ),
  escribir: seguidos(
    { ...juntos(1), motas: SALEN_TRES },
    { ...DECIDE_1, cuando: ['a los', '15 ns'] },
    { llega: '0' },
    { ...DECIDE_0, carga: 0.5, llega: null, motas: 'llllddddaaa' },
    { ...UN_0_ESCRITO, motas: TODA_FUERA, cuando: ['15 ns', 'después'] },
    { abierta: false },
  ),
  'leer-las-dos': seguidos(
    { precarga: true, seis: { ...UN_1, lineas: [1, 1] } },
    { precarga: false, abierta: true, seis: { ...UN_1, lineas: [1, 1], abierta: true } },
    { ...juntos(1), motas: SALEN_TRES, seis: { ...UN_1, lineas: [1, 0.6], abierta: true } },
    { compara: true, seis: { ...UN_1, lineas: [1, 0.2], abierta: true, dice: '1' } },
    { compara: false, amplifica: true, bit: 1, carga: 1, motas: REPOSO.motas },
    { abierta: false, seis: { ...UN_1, lineas: [1, 0.2], dice: '1' } },
  ),
  vaciarse: seguidos(
    RECIEN_ESCRITA,
    A_LOS_64_MS,
    { ...juntos(QUEDA), compara: true, motas: 'ssslddddaaa' },
    { compara: false, amplifica: true, bit: 1, carga: 1, motas: 'sssdddddddd' },
    { abierta: false, cuando: [] },
  ),
  'sin-refresco': seguidos(
    RECIEN_ESCRITA,
    A_LOS_64_MS,
    { carga: QUEDA ** 2, motas: 'ssspddddaaa', cuando: ['128 ms', 'después'] },
    { ...juntos(QUEDA ** 2), compara: true, motas: 'ssssddddaaa' },
    { ...UN_0_ESCRITO, motas: 'ssssaaaaaaa' },
  ),
  golpear: seguidos(
    { cuando: ['recién', 'refrescada'] },
    { vecina: true, cuando: ['1', 'apertura'] },
    { carga: 1.1 / 1.5, motas: 'ppddddddaaa', cuando: ['70\u202f000', 'aperturas'] },
    { carga: 0.7 / 1.5, motas: 'ssppddddaaa', cuando: ['139\u202f000', 'aperturas'] },
    {
      ...UN_0_ESCRITO,
      abierta: true,
      vecina: false,
      motas: 'ssssaaaaaaa',
      cuando: ['llega el', 'refresco'],
    },
  ),
  'leer-sin-parar': seguidos(
    { cuando: ['recién', 'refrescada'] },
    { vecina: true, cuando: ['1', 'lectura'] },
    { cuando: ['139\u202f000', 'lecturas'] },
    { vecina: false, cuando: ['1', 'apertura'] },
  ),
  'sin-precarga': seguidos(
    { bit: 0, cuando: ['acaba de', 'leer un 0'] },
    { ...juntos(1, 0), motas: 'llllllddaaa', cuando: [] },
    { compara: true },
    { ...UN_0_ESCRITO, motas: TODA_FUERA },
    { abierta: false, amplifica: false, precarga: true, bit: 0.5 },
  ),
  'cerrar-pronto': seguidos(
    {
      ...DECIDE_1,
      abierta: true,
      vaHacia: null,
      motas: 'ddddddaaaaa',
      cuando: ['a los', '15 ns'],
    },
    { abierta: false },
    {
      amplifica: false,
      bit: 0.5,
      carga: A_LOS_15_NS * QUEDA,
      motas: 'ppddddaaaaa',
      cuando: ['64 ms', 'después'],
    },
    { ...juntos(A_LOS_15_NS * QUEDA), compara: true, motas: 'ssddddaaaaa' },
    { ...UN_0_ESCRITO, motas: 'ssaaaaaaaaa' },
  ),
  'un-empujon': seguidos(
    {},
    { carga: 0.8, motas: 'ppddddddaaa', seis: { ...UN_1, anillo: [0.8, 0] } },
    { seis: UN_1 },
    { carga: 0.4, motas: 'sspppdddaaa' },
  ),
  'sin-corriente': seguidos(
    {},
    { corriente: false, bit: 0, seis: { ...UN_1, anillo: [0, 0] }, cuando: ['sin', 'corriente'] },
    { carga: 0.8, motas: 'ppddddddaaa', cuando: ['un rato', 'después'] },
    { carga: 0.4, motas: 'sspppdddaaa', cuando: ['más tarde'] },
    { corriente: true, bit: 0.5, seis: { ...UN_1, anillo: [0, 1] }, cuando: ['vuelve la', 'corriente'] },
  ),
} as const satisfies Readonly<Record<string, readonly EstadoDeCelda[]>>;
