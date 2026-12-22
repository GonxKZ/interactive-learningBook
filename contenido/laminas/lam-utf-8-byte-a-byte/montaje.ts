/**
 * Un punto de código que se reparte entre los huecos de sus bytes, en papel.
 *
 * Los bits del número están en una tira. Delante hay una bandeja por byte, con sus marcas ya pegadas y los huecos
 * vacíos. Al repartir, cada bit viaja a su hueco: es la misma tarjeta, con el mismo nombre en los dos sitios. Vale
 * para cualquier carácter, y también para las formas demasiado largas que la norma prohíbe.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface EstadoDelReparto {
  readonly codigo: number;
  /** Cuántos bytes se usan. Con más de los necesarios sale una forma prohibida. */
  readonly bytes: number;
  readonly repartido: boolean;
}

/** Hasta qué número llega cada plantilla y cuántos bits le caben. Lo dice el RFC 3629, §3. */
export const PLANTILLAS = [
  { bytes: 1, hasta: 0x7f, huecos: 7, delPrimero: 7, marca: '0' },
  { bytes: 2, hasta: 0x7ff, huecos: 11, delPrimero: 5, marca: '110' },
  { bytes: 3, hasta: 0xffff, huecos: 16, delPrimero: 4, marca: '1110' },
  { bytes: 4, hasta: 0x10_ffff, huecos: 21, delPrimero: 3, marca: '11110' },
] as const;
type Plantilla = (typeof PLANTILLAS)[number];

const plantillaDe = (bytes: number): Plantilla =>
  PLANTILLAS.find((una) => una.bytes === bytes) ?? PLANTILLAS[3];

export const bytesQueTocan = (codigo: number): number =>
  PLANTILLAS.find(({ hasta }) => codigo <= hasta)?.bytes ?? 4;

/** Los números que se reservó UTF-16. No son caracteres, y UTF-8 tampoco los admite. */
const esSustituto = (codigo: number): boolean => codigo >= 0xd800 && codigo <= 0xdfff;

export const esValido = ({ codigo, bytes }: EstadoDelReparto): boolean =>
  codigo <= 0x10_ffff && !esSustituto(codigo) && bytes === bytesQueTocan(codigo);

export function deCaracter(caracter: string, repartido = false): EstadoDelReparto {
  const codigo = caracter.codePointAt(0) ?? 0;
  return { codigo, bytes: bytesQueTocan(codigo), repartido };
}

interface Bit {
  /** Contado desde la derecha: el 0 es el de las unidades. */
  readonly peso: number;
  readonly valor: 0 | 1;
  /** Está ahí para completar: el número no lo necesita. */
  readonly sobra: boolean;
  /** En qué byte cae, contando desde el primero. */
  readonly byte: number;
  /** En qué casilla de ese byte, de 0 a 7 desde la izquierda. */
  readonly casilla: number;
}

/** Los bits del número, de izquierda a derecha, con el sitio que le toca a cada uno. */
export function reparto({ codigo, bytes }: EstadoDelReparto): readonly Bit[] {
  const { huecos, delPrimero, marca } = plantillaDe(bytes);
  const cifras = codigo.toString(2).length;
  return Array.from({ length: huecos }, (_, i): Bit => {
    const peso = huecos - 1 - i;
    const enElPrimero = i < delPrimero;
    return {
      peso,
      valor: ((codigo >>> peso) & 1) === 1 ? 1 : 0,
      sobra: peso >= cifras,
      byte: enElPrimero ? 0 : 1 + Math.floor((i - delPrimero) / 6),
      casilla: enElPrimero ? marca.length + i : 2 + ((i - delPrimero) % 6),
    };
  });
}

/** Los bytes que quedan escritos, sumando las marcas y los bits. */
export function bytesDe(estado: EstadoDelReparto): readonly number[] {
  const bits = reparto(estado);
  return Array.from({ length: estado.bytes }, (_, byte) =>
    Array.from(marcaDe(estado.bytes, byte)).reduce(
      (total, cifra, i) => total + (cifra === '1' ? 2 ** (7 - i) : 0),
      bits.reduce(
        (total, bit) => total + (bit.byte === byte && bit.valor === 1 ? 2 ** (7 - bit.casilla) : 0),
        0,
      ),
    ),
  );
}

const marcaDe = (bytes: number, byte: number): string => (byte === 0 ? plantillaDe(bytes).marca : '10');

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

const PASO = 1.05;
const ENTRE_BYTES = 9.4;
const MESA = 0.2;
const BANDEJA = 0.22;
const TARJETA = { ancho: 0.92, alto: 0.12, fondo: 1.1 } as const;
const Z = { caracter: -5.6, tira: -1.6, bandeja: 2.6 } as const;
const TURNOS = { caracter: 0, bits: 0.35, marcas: 0.7, bandejas: 1 } as const;

const xDeLaCasilla = (bytes: number, byte: number, casilla: number): number =>
  (byte - (bytes - 1) / 2) * ENTRE_BYTES + (casilla - 3.5) * PASO;

/** En la tira van seguidos, con un hueco pequeño entre un grupo y el siguiente. */
function xEnLaTira({ peso, byte }: Bit, bytes: number): number {
  const { huecos } = plantillaDe(bytes);
  const i = huecos - 1 - peso;
  return (i - (huecos - 1) / 2) * PASO + (byte - (bytes - 1) / 2) * 0.6;
}

const letrero = (texto: string, cuerpo = 0.62): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];
const enHexadecimal = (valor: number): string => valor.toString(16).padStart(2, '0');

const piezaDelBit = ({ sobra, byte }: Bit): string =>
  sobra ? 'ceros-de-delante' : byte === 0 ? 'los-de-arriba' : 'grupo-de-seis';

/** Un byte: la bandeja, sus marcas pegadas, los huecos y, detrás, lo que vale en hexadecimal. */
function bandeja(estado: EstadoDelReparto, byte: number, valor: number): readonly Solido[] {
  const { bytes, repartido } = estado;
  const pieza = byte === 0 ? 'primer-byte' : 'byte-que-sigue';
  const marca = marcaDe(bytes, byte);
  const centro = (byte - (bytes - 1) / 2) * ENTRE_BYTES;
  const abajo = { aparte: [0, 0.35, 0.4], turno: TURNOS.bandejas } as const;
  return [
    {
      id: `bandeja-${byte}`,
      pieza,
      forma: 'caja',
      en: [centro, MESA, Z.bandeja],
      mide: [8 * PASO + 0.3, BANDEJA, 1.6],
      material: 'carton',
      ...abajo,
    },
    ...Array.from(marca, (cifra, i): Solido => ({
      id: `marca-${byte}-${i}`,
      pieza: byte === 0 ? 'marca-de-cuantos' : 'marca-de-seguir',
      forma: 'caja',
      en: [xDeLaCasilla(bytes, byte, i), MESA + BANDEJA, Z.bandeja],
      mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
      material: 'papel',
      tono: -0.45,
      aparte: [0, 1.1, 0.4],
      turno: TURNOS.marcas,
      impresos: letrero(cifra),
    })),
    {
      id: `huecos-${byte}`,
      pieza: byte === 0 ? 'hueco-de-arriba' : 'hueco-de-seis',
      forma: 'caja',
      en: [xDeLaCasilla(bytes, byte, marca.length), MESA + BANDEJA, Z.bandeja],
      mide: [TARJETA.ancho, 0.02, TARJETA.fondo],
      material: 'carton',
      tono: -0.6,
      copias: { cuantas: [8 - marca.length, 1, 1], paso: [PASO, 1, 1] },
      ...abajo,
    },
    {
      id: `valor-${byte}`,
      pieza,
      forma: 'caja',
      en: [centro, MESA, Z.bandeja + 1.75],
      mide: [2, 0.06, 1],
      material: 'papel',
      tono: 0.3,
      luz: repartido ? 1 : 0,
      ...abajo,
      impresos: letrero(repartido ? enHexadecimal(valor) : '··', 0.7),
    },
  ];
}

/** La tarjeta de un bit, en la tira o en su hueco. */
function tarjetaDelBit(bit: Bit, { bytes, repartido }: EstadoDelReparto): Solido {
  const en: V3 = repartido
    ? [xDeLaCasilla(bytes, bit.byte, bit.casilla), MESA + BANDEJA + 0.02, Z.bandeja]
    : [xEnLaTira(bit, bytes), MESA + 0.1, Z.tira];
  return {
    id: `bit-${bit.peso}`,
    pieza: piezaDelBit(bit),
    forma: 'caja',
    en,
    mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
    material: 'papel',
    tono: bit.sobra ? -0.1 : 0.3,
    luz: bit.valor === 1 ? 1 : 0.12,
    aparte: repartido ? [0, 1.9, 0.4] : [0, 1.75, 0],
    turno: TURNOS.bits,
    impresos: letrero(String(bit.valor)),
  };
}

/** Un hilo por grupo, de su sitio en la tira a su byte. Dice de dónde ha salido lo que ya no está. */
function hilos(estado: EstadoDelReparto): readonly Solido[] {
  const { bytes, repartido } = estado;
  const bits = reparto(estado);
  return Array.from({ length: bytes }, (_, byte): Solido => {
    const suyos = bits.filter((bit) => bit.byte === byte);
    const medio = (x: (bit: Bit) => number): number =>
      suyos.reduce((total, bit) => total + x(bit), 0) / Math.max(1, suyos.length);
    const de: V3 = [medio((bit) => xEnLaTira(bit, bytes)), MESA + 0.12, Z.tira + 0.7];
    return {
      id: `hilo-${byte}`,
      pieza: byte === 0 ? 'los-de-arriba' : 'grupo-de-seis',
      forma: 'hilo',
      en: de,
      hasta: repartido
        ? [medio((bit) => xDeLaCasilla(bytes, bit.byte, bit.casilla)), MESA + BANDEJA, Z.bandeja - 0.8]
        : [de[0], de[1] + 0.01, de[2]],
      radio: repartido ? 0.05 : 0.001,
      arco: repartido ? 0.5 : 0,
      material: 'papel',
      luz: repartido ? 0.7 : 0,
    };
  });
}

const REGLA = { ancho: 5.4, fondo: 3.6 } as const;

/** Las cuatro plantillas y la pestaña de la que se está usando. */
function reglaDelTamano(estado: EstadoDelReparto, x: number): readonly Solido[] {
  const fila = estado.bytes - 1;
  return [
    {
      id: 'regla',
      pieza: 'tamano',
      forma: 'caja',
      en: [x, MESA, Z.caracter + 0.2],
      mide: [REGLA.ancho, 0.06, REGLA.fondo],
      material: 'papel',
      tono: -0.15,
      aparte: [0, 1.6, 0],
      turno: TURNOS.caracter,
      impresos: PLANTILLAS.map(({ bytes, hasta }, i): Impreso => ({
        texto: `${bytes}  hasta ${comoPunto(hasta)}`,
        en: [0.2, (i - 1.5) * 0.85],
        cuerpo: 0.42,
        letra: 'codigo',
      })),
    },
    {
      id: 'pestana-del-tamano',
      pieza: 'tamano',
      forma: 'caja',
      en: [x - REGLA.ancho / 2 - 0.1, MESA + 0.06, Z.caracter + 0.2 + (fila - 1.5) * 0.85],
      mide: [0.6, 0.12, 0.6],
      material: 'papel',
      // La luz se apaga cuando se usan más bytes de los que tocan: ahí la regla dice que no.
      luz: esValido(estado) ? 1 : 0,
      tono: esValido(estado) ? 0 : -0.8,
      aparte: [0, 1.6, 0],
      turno: TURNOS.caracter,
    },
  ];
}

const CARA = 0x1_f600;
/** La cara sonriente va recortada en papel: impresa en un solo color sería un disco negro. */
const CARA_DE_PAPEL: readonly Solido[] = (
  [
    ['cara', [0, 0], [2.2, 0.14, 2.2], -0.25],
    ['ojo-izquierdo', [-0.42, -0.3], [0.26, 0.2, 0.42], -1],
    ['ojo-derecho', [0.42, -0.3], [0.26, 0.2, 0.42], -1],
    ['boca', [0, 0.38], [1.15, 0.2, 0.52], -1],
  ] as const
).map(([id, [x, z], mide, tono]) => ({
  id,
  pieza: 'caracter',
  forma: 'cilindro',
  en: [-6 + x, MESA + 0.1, Z.caracter + 0.2 + z],
  mide,
  material: id === 'cara' ? 'papel' : 'carton',
  tono,
  aparte: [0, 1.6, 0],
  turno: TURNOS.caracter,
}));

const comoPunto = (codigo: number): string => `U+${codigo.toString(16).toUpperCase().padStart(4, '0')}`;

export function montaje(estado: EstadoDelReparto): Montaje {
  const { codigo, bytes } = estado;
  const ancho = Math.max(bytes * ENTRE_BYTES, 17) + 1;
  const valores = bytesDe(estado);
  const bits = reparto(estado);
  const arriba = { material: 'papel', aparte: [0, 1.6, 0], turno: TURNOS.caracter } as const;
  return {
    metros: 1e-2,
    pose: {
      mira: [0, 0.4, -0.8],
      distancia: Math.max(31, ancho * 1.4),
      grados: 0,
      altura: 56,
    },
    solidos: [
      { id: 'mesa', forma: 'caja', en: [0, 0, -0.8], mide: [ancho, MESA, 14.4], material: 'carton' },
      {
        id: 'caracter',
        pieza: 'caracter',
        forma: 'caja',
        en: [-6, MESA, Z.caracter + 0.2],
        mide: [3, 0.1, 3.6],
        ...arriba,
        tono: 0.4,
        luz: 0.5,
        impresos: codigo === CARA ? [] : [{ texto: String.fromCodePoint(codigo), en: [0, 0], cuerpo: 2 }],
      },
      ...(codigo === CARA ? CARA_DE_PAPEL : []),
      {
        id: 'punto',
        pieza: 'punto',
        forma: 'caja',
        en: [-1.6, MESA, Z.caracter + 0.2],
        mide: [4.2, 0.1, 1.3],
        ...arriba,
        tono: 0.2,
        luz: 1,
        impresos: letrero(comoPunto(codigo), 0.8),
      },
      ...reglaDelTamano(estado, 5.2),
      {
        id: 'tira',
        pieza: 'bits',
        forma: 'caja',
        en: [0, MESA, Z.tira],
        mide: [plantillaDe(bytes).huecos * PASO + bytes * 0.6 + 0.3, 0.1, 1.5],
        material: 'papel',
        tono: -0.3,
        aparte: [0, 0.35, 0],
        turno: TURNOS.bandejas,
        // Al irse las tarjetas queda escrito lo que había en cada sitio.
        impresos: bits.map((bit): Impreso => ({
          texto: String(bit.valor),
          en: [xEnLaTira(bit, bytes), 0],
          cuerpo: 0.5,
          letra: 'codigo',
        })),
      },
      ...bits.map((bit) => tarjetaDelBit(bit, estado)),
      ...hilos(estado),
      ...valores.flatMap((valor, byte) => bandeja(estado, byte, valor)),
    ],
  };
}

const ENIE = deCaracter('ñ');
const EURO = deCaracter('€', true);
const CARITA = deCaracter('😀', true);
/** El punto de una ruta metido en dos bytes: `c0 ae`. */
const PUNTO_LARGO: EstadoDelReparto = { codigo: 0x2e, bytes: 2, repartido: false };

const repetido = <T>(uno: T, veces: number): readonly T[] => Array.from({ length: veces }, () => uno);

/** En el papel, la eñe del capítulo, todavía sin repartir. */
export const REPOSO: EstadoDelReparto = ENIE;

/** Un estado por paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly EstadoDelReparto[]>> = {
  'una-enie': [...repetido(ENIE, 6), ...repetido({ ...ENIE, repartido: true }, 4)],
  'de-vuelta': [...repetido(EURO, 5), ...repetido({ ...EURO, repartido: false }, 3)],
  // Hasta que no aparece el primer byte no se puede juntar nada. Entonces los bits dejan sus huecos y forman el número.
  'caer-en-medio': [...repetido(CARITA, 3), { ...CARITA, repartido: false }],
  'demasiado-largo': [
    deCaracter('.'),
    PUNTO_LARGO,
    { ...PUNTO_LARGO, repartido: true },
    { ...PUNTO_LARGO, repartido: true },
  ],
};

export function estadoDelPaso(recorrido: string, paso: number): EstadoDelReparto {
  const suyo = PASOS[recorrido]?.[paso];
  if (suyo === undefined) throw new RangeError(`No hay un paso ${paso + 1} en «${recorrido}»`);
  return suyo;
}
