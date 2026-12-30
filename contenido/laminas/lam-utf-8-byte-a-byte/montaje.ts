/**
 * Un punto de código que se reparte entre los huecos de sus bytes, en papel.
 *
 * Los bits del número están en una tira. Delante hay una bandeja por byte, con sus marcas ya pegadas y los huecos
 * vacíos. Al repartir, cada bit viaja a su hueco: es la misma tarjeta, con el mismo nombre en los dos sitios. Al leer
 * hace el viaje de vuelta, y hasta que no llega no se sabe qué carácter era. Vale para cualquiera, y también para las
 * formas demasiado largas que la norma prohíbe.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface EstadoDelReparto {
  readonly codigo: number;
  /** Cuántos bytes se usan. Con más de los necesarios sale una forma prohibida. */
  readonly bytes: number;
  /** Cuántos bytes tienen ya sus bits, empezando por el último. */
  readonly llenos: number;
  /** Lo último que ha averiguado quien lee, o `null` si se está guardando y se sabe todo desde el principio. */
  readonly leido: 'bytes' | 'bits' | 'punto' | 'caracter' | null;
  /** Los bytes que se están mirando. Si no hay ninguno, todos por igual. */
  readonly mirados: readonly number[];
}
type Forma = Pick<EstadoDelReparto, 'codigo' | 'bytes'>;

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

/** Unicode acaba en U+10FFFF, y los sustitutos se los reservó UTF-16. Ni unos ni otros son caracteres. */
const esCaracter = (codigo: number): boolean =>
  codigo <= 0x10_ffff && !(codigo >= 0xd800 && codigo <= 0xdfff);

export const esValido = ({ codigo, bytes }: Forma): boolean =>
  esCaracter(codigo) && bytes === bytesQueTocan(codigo);

/** Un número y los bytes que se le dan, que no tienen por qué ser los que le tocan. */
export const conBytes = (codigo: number, bytes: number): EstadoDelReparto => ({
  codigo,
  bytes,
  llenos: 0,
  leido: null,
  mirados: [],
});
export function deCaracter(caracter: string): EstadoDelReparto {
  const codigo = caracter.codePointAt(0) ?? 0;
  return conBytes(codigo, bytesQueTocan(codigo));
}
/** El mismo, con todos los bits en su byte. */
export const repartido = (estado: EstadoDelReparto): EstadoDelReparto => ({
  ...estado,
  llenos: estado.bytes,
});

const estaLleno = ({ bytes, llenos }: EstadoDelReparto, byte: number): boolean => byte >= bytes - llenos;
/** Si se está mirando otro byte, y este no. */
const seAparta = ({ mirados }: EstadoDelReparto, byte: number): boolean =>
  mirados.length > 0 && !mirados.includes(byte);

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
export function reparto({ codigo, bytes }: Forma): readonly Bit[] {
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
export function bytesDe(estado: Forma): readonly number[] {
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

const letrero = (texto: string, cuerpo = 0.87): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];
const enHexadecimal = (valor: number): string => valor.toString(16).padStart(2, '0');

/** Con un solo byte no se reparte nada: los siete bits son los del número y ya está. */
function piezaDelGrupo(bytes: number, byte: number): string {
  if (bytes === 1) return 'bits';
  return byte === 0 ? 'los-de-arriba' : 'grupo-de-seis';
}

/** Un byte: la bandeja, sus marcas pegadas, los huecos y, detrás, lo que vale en hexadecimal. */
function bandeja(estado: EstadoDelReparto, byte: number, valor: number): readonly Solido[] {
  const { bytes, leido, mirados } = estado;
  const pieza = byte === 0 ? 'primer-byte' : 'byte-que-sigue';
  // Quien lee tiene los bytes desde el principio. Quien guarda los va escribiendo.
  const escrito = leido !== null || estaLleno(estado, byte);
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
      luz: mirados.includes(byte) ? 0.7 : 0,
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
      luz: escrito && !seAparta(estado, byte) ? 1 : 0,
      ...abajo,
      impresos: letrero(escrito ? enHexadecimal(valor) : '··', 0.9),
    },
  ];
}

/** La tarjeta de un bit, en la tira o en su hueco. */
function tarjetaDelBit(bit: Bit, estado: EstadoDelReparto): Solido {
  const { bytes } = estado;
  const enSuByte = estaLleno(estado, bit.byte);
  const en: V3 = enSuByte
    ? [xDeLaCasilla(bytes, bit.byte, bit.casilla), MESA + BANDEJA + 0.02, Z.bandeja]
    : [xEnLaTira(bit, bytes), MESA + 0.1, Z.tira];
  return {
    id: `bit-${bit.peso}`,
    pieza: bit.sobra ? 'ceros-de-delante' : piezaDelGrupo(bytes, bit.byte),
    forma: 'caja',
    en,
    mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
    material: 'papel',
    tono: bit.sobra ? -0.1 : 0.3,
    luz: bit.valor === 1 && !seAparta(estado, bit.byte) ? 1 : 0.12,
    aparte: enSuByte ? [0, 1.9, 0.4] : [0, 1.75, 0],
    turno: TURNOS.bits,
    impresos: letrero(String(bit.valor)),
  };
}

/** Un hilo por grupo, de su sitio en la tira a su byte. Dice de dónde ha salido lo que ya no está. */
function hilos(estado: EstadoDelReparto): readonly Solido[] {
  const { bytes } = estado;
  const bits = reparto(estado);
  return Array.from({ length: bytes }, (_, byte): Solido => {
    const lleno = estaLleno(estado, byte);
    const suyos = bits.filter((bit) => bit.byte === byte);
    const medio = (x: (bit: Bit) => number): number =>
      suyos.reduce((total, bit) => total + x(bit), 0) / Math.max(1, suyos.length);
    const de: V3 = [medio((bit) => xEnLaTira(bit, bytes)), MESA + 0.12, Z.tira + 0.7];
    return {
      id: `hilo-${byte}`,
      pieza: piezaDelGrupo(bytes, byte),
      forma: 'hilo',
      en: de,
      hasta: lleno
        ? [medio((bit) => xDeLaCasilla(bytes, bit.byte, bit.casilla)), MESA + BANDEJA, Z.bandeja - 0.8]
        : [de[0], de[1] + 0.01, de[2]],
      radio: lleno ? 0.05 : 0.001,
      arco: lleno ? 0.5 : 0,
      material: 'papel',
      luz: lleno && !seAparta(estado, byte) ? 0.7 : 0,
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
/**
 * La cara sonriente va recortada en papel: impresa en un solo color sería un disco negro. Mientras quien lee no sabe
 * que es ella, está metida en la mesa, debajo de su papel.
 */
const caraDePapel = (seSabe: boolean): readonly Solido[] =>
  (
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
    en: [-6 + x, seSabe ? MESA + 0.1 : 0, Z.caracter + 0.2 + z],
    mide,
    material: id === 'cara' ? 'papel' : 'carton',
    tono,
    aparte: [0, seSabe ? 1.6 : 0, 0],
    turno: TURNOS.caracter,
  }));

const comoPunto = (codigo: number): string => `U+${codigo.toString(16).toUpperCase().padStart(4, '0')}`;

/** En el papel, la eñe del capítulo, todavía sin repartir. */
export const REPOSO: EstadoDelReparto = deCaracter('ñ');

/** Lo que va impreso en el papel del carácter. Un número que no es de ninguno se dibuja como lo haría un navegador. */
function dibujoDe({ codigo, leido }: EstadoDelReparto): readonly Impreso[] {
  if (codigo === CARA || (leido !== null && leido !== 'caracter')) return [];
  return [{ texto: esCaracter(codigo) ? String.fromCodePoint(codigo) : '\uFFFD', en: [0, 0], cuerpo: 2 }];
}

export function montaje(estado: EstadoDelReparto = REPOSO): Montaje {
  const { codigo, bytes, leido } = estado;
  const seSabeElCaracter = leido === null || leido === 'caracter';
  const seSabeElPunto = seSabeElCaracter || leido === 'punto';
  const ancho = Math.max(bytes * ENTRE_BYTES, 16.6) + 0.3;
  const valores = bytesDe(estado);
  const bits = reparto(estado);
  const arriba = { material: 'papel', aparte: [0, 1.6, 0], turno: TURNOS.caracter } as const;
  return {
    metros: 1e-2,
    pose: {
      mira: [0, 0.4, -0.8],
      // La justa para que la mesa quepa en un marco de 4 a 3 con uno, dos, tres y cuatro bytes.
      distancia: 4.4 + ancho * 1.68,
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
        luz: seSabeElCaracter ? 0.5 : 0,
        impresos: dibujoDe(estado),
      },
      ...(codigo === CARA ? caraDePapel(seSabeElCaracter) : []),
      {
        id: 'punto',
        pieza: 'punto',
        forma: 'caja',
        en: [-1.6, MESA, Z.caracter + 0.2],
        mide: [4.2, 0.1, 1.3],
        ...arriba,
        tono: 0.2,
        luz: seSabeElPunto ? 1 : 0,
        impresos: letrero(seSabeElPunto ? comoPunto(codigo) : 'U+····', 0.8),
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
        // Al irse una tarjeta queda escrito lo que había en su sitio. Quien lee aún no ha puesto ninguna.
        impresos: bits
          .filter(({ byte }) => estaLleno(estado, byte))
          .map((bit): Impreso => ({
            texto: leido === 'bytes' ? '·' : String(bit.valor),
            en: [xEnLaTira(bit, bytes), 0],
            cuerpo: 0.75,
            letra: 'codigo',
          })),
      },
      ...bits.map((bit) => tarjetaDelBit(bit, estado)),
      ...hilos(estado),
      ...valores.flatMap((valor, byte) => bandeja(estado, byte, valor)),
    ],
  };
}

const repetido = <T>(uno: T, veces: number): readonly T[] => Array.from({ length: veces }, () => uno);

/** Lo que tiene delante quien lee: los bits en sus bytes, y nada más. */
const alLlegar = (caracter: string): EstadoDelReparto => ({
  ...repartido(deCaracter(caracter)),
  leido: 'bytes',
});
/** Los bits dejan sus huecos y se juntan en la tira. */
const juntar = (estado: EstadoDelReparto, leido: 'bits' | 'punto' | 'caracter'): EstadoDelReparto => ({
  ...estado,
  llenos: 0,
  leido,
  mirados: [],
});
const mirar = (estado: EstadoDelReparto, ...mirados: readonly number[]): EstadoDelReparto => ({
  ...estado,
  mirados,
});

const EURO = alLlegar('€');
const CARITA = alLlegar('😀');
/** El punto de una ruta metido en dos bytes: `c0 ae`. */
const PUNTO_LARGO = conBytes(0x2e, 2);

/** Un estado por paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly EstadoDelReparto[]>> = {
  // Primero bajan los seis de la derecha y después, los cinco que quedan.
  'una-enie': [
    ...repetido(REPOSO, 6),
    { ...REPOSO, llenos: 1 },
    { ...REPOSO, llenos: 1 },
    { ...REPOSO, llenos: 2 },
    { ...REPOSO, llenos: 2 },
  ],
  'de-vuelta': [
    ...repetido(mirar(EURO, 0), 3),
    ...repetido(mirar(EURO, 1, 2), 2),
    juntar(EURO, 'bits'),
    juntar(EURO, 'punto'),
    juntar(EURO, 'caracter'),
  ],
  // `f0 9f 98 80`: se cae en el tercero y se retrocede hasta el primero.
  'caer-en-medio': [
    mirar(CARITA, 2),
    mirar(CARITA, 2),
    mirar(CARITA, 1),
    mirar(CARITA, 0),
    juntar(CARITA, 'caracter'),
  ],
  'demasiado-largo': [
    repartido(deCaracter('.')),
    PUNTO_LARGO,
    repartido(PUNTO_LARGO),
    repartido(PUNTO_LARGO),
  ],
};

export function estadoDelPaso(recorrido: string, paso: number): EstadoDelReparto {
  const suyo = PASOS[recorrido]?.[paso];
  if (suyo === undefined) throw new RangeError(`No hay un paso ${paso + 1} en «${recorrido}»`);
  return suyo;
}
