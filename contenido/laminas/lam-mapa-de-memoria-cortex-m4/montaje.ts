/**
 * Los 4 GiB de direcciones de un Cortex-M4, en 256 hojas.
 *
 * Cada hoja son 16 MiB. Se leen como una página: 16 renglones de 1 MiB, y dentro de un renglón las direcciones van
 * de izquierda a derecha. Todo está a esa escala: el bus privado es un renglón de una hoja y la SRAM de verdad, tres
 * dieciseisavos de otro. Solo se agrandan el puerto A, el VTOR y la MPU, que no llegarían a verse. Un acceso enciende
 * su hoja entera, que se ve por el canto con la pila cerrada, y pone una luz en su dirección exacta.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { aliasDelBit, bitDelAlias } from '#dominio/cortex-m/mapa.ts';

export interface EstadoDelMapa {
  /** La dirección que ha pedido el procesador, `'procesador'` si está con sus cuentas, o `null` si no ha empezado. */
  readonly direccion: number | 'procesador' | null;
}

export const REPOSO: EstadoDelMapa = { direccion: null };

const MIB = 2 ** 20;
export const BYTES_DE_HOJA = 16 * MIB;
const RENGLONES = BYTES_DE_HOJA / MIB;
/** El lado de una hoja. Un renglón mide 1 de alto. */
const LADO = 16;
const GROSOR = 0.1;
const PASO = 0.16;

/** Dónde cae una dirección: en qué hoja, en qué renglón y a qué altura del renglón. */
export function donde(direccion: number): V3 {
  const hoja = Math.floor(direccion / BYTES_DE_HOJA);
  const renglon = Math.floor(direccion / MIB) % RENGLONES;
  const enElRenglon = (direccion % MIB) / MIB;
  return [-LADO / 2 + enElRenglon * LADO, hoja * PASO, -LADO / 2 + renglon + 0.5];
}

interface Region {
  readonly pieza: string;
  readonly desde: number;
  readonly hojas: number;
  readonly tono: number;
}

/** Las siete regiones, en hojas. El bus privado y lo del fabricante comparten la 224, y esa va aparte. */
export const REGIONES: readonly Region[] = [
  { pieza: 'codigo', desde: 0, hojas: 32, tono: 0 },
  { pieza: 'sram', desde: 32, hojas: 32, tono: -0.4 },
  { pieza: 'perifericos', desde: 64, hojas: 32, tono: 0 },
  { pieza: 'ram-externa', desde: 96, hojas: 64, tono: -0.4 },
  { pieza: 'dispositivos-externos', desde: 160, hojas: 64, tono: 0 },
  { pieza: 'fabricante', desde: 225, hojas: 31, tono: 0 },
];
const HOJA_DEL_BUS = 224;

/** Aire entre dos regiones al separarlas. */
const HUECO = 3;
const subir = (region: number): V3 => [0, region * HUECO, 0];
const regionDe = (hoja: number): number => {
  const i = REGIONES.findIndex(({ desde, hojas }) => hoja >= desde && hoja < desde + hojas);
  return i === -1 ? REGIONES.length - 1 : i;
};

const hojas: readonly Solido[] = REGIONES.map(({ pieza, desde, hojas: cuantas, tono }, i) => ({
  id: `hojas-${pieza}`,
  pieza,
  forma: 'caja',
  en: [0, desde * PASO, 0],
  mide: [LADO, GROSOR, LADO],
  material: 'papel',
  tono,
  aparte: subir(pieza === 'fabricante' ? i + 1 : i),
  turno: 1 - i / REGIONES.length,
  copias: { cuantas: [1, cuantas, 1], paso: [1, PASO, 1] },
}));

interface Zona {
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  /** Cuánto ocupa a lo ancho y a lo alto, en unidades del dibujo. */
  readonly mide: readonly [ancho: number, alto: number];
  readonly material: Solido['material'];
  /** Cuánto sale de la hoja al despiezar, para que se lea debajo. */
  readonly sale: number;
  readonly encima?: number;
}

/** Lo que hay que mover algo hacia delante para que salga entero de debajo de su región. */
const FUERA = LADO + 1.5;

/** Un trozo de una hoja. Las que están a escala dan su tamaño en bytes. */
function zona({ id, pieza, desde, mide: [ancho, alto], material, sale, encima = 0 }: Zona): Solido {
  const [x, y, z] = donde(desde);
  const [dx, dy, dz] = subir(regionDe(Math.floor(desde / BYTES_DE_HOJA)));
  return {
    id,
    pieza,
    forma: 'caja',
    en: [x + ancho / 2, y + GROSOR + encima, z - 0.5 + alto / 2],
    mide: [ancho, 0.04, alto],
    material,
    aparte: [dx, dy, dz + sale],
    turno: 0,
  };
}
const renglones = (bytes: number): readonly [number, number] =>
  bytes < MIB ? [(bytes / MIB) * LADO, 1] : [LADO, bytes / MIB];

const HOJAS_DE_UN_ALIAS = (32 * MIB) / BYTES_DE_HOJA;
const alias = (region: 'sram' | 'perifericos', desde: number): Solido => {
  const [x, y, z] = donde(desde);
  const [dx, dy, dz] = subir(regionDe(Math.floor(desde / BYTES_DE_HOJA)));
  return {
    id: `alias-${region}`,
    pieza: `${region}/alias`,
    forma: 'caja',
    en: [x + LADO / 2, y + 0.02, z - 0.5 + LADO / 2],
    mide: [LADO + 0.4, GROSOR, LADO + 0.4],
    material: 'carton',
    tono: 0.3,
    aparte: [dx - FUERA, dy, dz],
    turno: 0,
    copias: { cuantas: [1, HOJAS_DE_UN_ALIAS, 1], paso: [1, PASO, 1] },
  };
};

const FIJOS: readonly Solido[] = [
  ...hojas,
  zona({
    id: 'flash',
    pieza: 'codigo/flash',
    desde: 0x08000000,
    mide: renglones(2 * MIB),
    material: 'silicio',
    sale: FUERA + 1,
  }),
  zona({
    id: 'bits',
    pieza: 'sram/bits',
    desde: 0x20000000,
    mide: renglones(MIB),
    material: 'carton',
    sale: FUERA,
  }),
  zona({
    id: 'memoria',
    pieza: 'sram/memoria',
    desde: 0x20000000,
    mide: renglones(192 * 1024),
    material: 'silicio',
    sale: FUERA,
    encima: 0.04,
  }),
  alias('sram', 0x22000000),
  zona({
    id: 'puerto-a',
    pieza: 'perifericos/puerto-a',
    desde: 0x40020000,
    mide: [0.5, 1],
    material: 'silicio',
    sale: FUERA,
  }),
  alias('perifericos', 0x42000000),
  {
    id: 'hoja-compartida',
    pieza: 'fabricante',
    forma: 'caja',
    en: [0, HOJA_DEL_BUS * PASO, 0.5],
    mide: [LADO, GROSOR, LADO - 1],
    material: 'papel',
    aparte: subir(REGIONES.length),
    turno: 0.15,
  },
  {
    id: 'bus-privado',
    pieza: 'bus-privado',
    forma: 'caja',
    en: [0, HOJA_DEL_BUS * PASO, -LADO / 2 + 0.5],
    mide: [LADO, GROSOR, 1],
    material: 'silicio',
    aparte: subir(REGIONES.length - 1),
    turno: 0.15,
  },
  ...(
    [
      ['vtor', 0xe000ed08, 0],
      ['mpu', 0xe000ed90, 0.6],
    ] as const
  ).map(([nombre, direccion, aUnLado]): Solido => {
    const [x, y, z] = donde(direccion);
    return {
      id: nombre,
      pieza: `bus-privado/${nombre}`,
      forma: 'caja',
      en: [x + aUnLado, y + GROSOR, z],
      mide: [0.4, 0.3, 0.7],
      material: 'electrodo',
      aparte: [0, (REGIONES.length - 1) * HUECO + 2, 0],
      turno: 0,
    };
  }),
];

const PROCESADOR: V3 = [18, 0, 0];

/** Las que son una hoja de papel o de cartón. Los trozos que llevan encima son más finos. */
const HOJAS = FIJOS.filter((solido) => solido.forma === 'caja' && solido.mide[1] === GROSOR);

/** Menos que el aire entre dos hojas y más que lo que sobresale un trozo de la suya. */
const PEGADO = 0.05;

/** Lo de más arriba que hay debajo de un punto. Al despiezar, lo que esté ahí va con ello. */
function debajoDe([x, y, z]: V3, solidos: readonly Solido[]): Pick<Solido, 'pieza' | 'aparte' | 'turno'> {
  const debajo = solidos.findLast((solido) => {
    if (solido.forma !== 'caja') return false;
    const { en, mide, copias } = solido;
    const alto = mide[1] + ((copias?.cuantas[1] ?? 1) - 1) * PASO;
    return (
      Math.abs(x - en[0]) <= mide[0] / 2 &&
      Math.abs(z - en[2]) <= mide[2] / 2 &&
      en[1] <= y + PEGADO &&
      y <= en[1] + alto + PEGADO
    );
  });
  const { pieza, aparte = [0, 0, 0], turno = 0 } = debajo ?? {};
  return { ...(pieza === undefined ? {} : { pieza }), aparte, turno };
}

/** Lo que enciende una dirección: su hoja, que asoma por los cuatro lados, y su sitio exacto en ella. */
function acceso(direccion: number, i: number): readonly Solido[] {
  const [x, y, z] = donde(direccion);
  const en: V3 = [x, y + GROSOR, z];
  return [
    {
      id: `hoja-${i}`,
      ...debajoDe(en, HOJAS),
      forma: 'caja',
      en: [0, y, 0],
      mide: [LADO + 0.6, GROSOR, LADO + 0.6],
      material: 'papel',
      luz: 1,
    },
    {
      id: `acceso-${i}`,
      ...debajoDe(en, FIJOS),
      forma: 'esfera',
      en,
      mide: [0.5, 0.5, 0.5],
      material: 'dato',
      luz: 1,
    },
  ];
}

/** Las direcciones que enciende un acceso: la suya y, si es el alias de un bit, la de la palabra de ese bit. */
export function encendidas({ direccion }: EstadoDelMapa): readonly number[] {
  if (typeof direccion !== 'number') return [];
  const suyo = bitDelAlias(direccion);
  return suyo === null ? [direccion] : [direccion, suyo.direccion];
}

export const montaje = (estado: EstadoDelMapa): Montaje => ({
  metros: 1e-3,
  pose: { mira: [-2, 30, 0], distancia: 158, grados: -32, altura: 22 },
  solidos: [
    ...FIJOS,
    {
      id: 'procesador',
      pieza: 'procesador',
      forma: 'caja',
      en: PROCESADOR,
      mide: [5, 1, 5],
      material: 'silicio',
      luz: estado.direccion === 'procesador' ? 1 : 0,
      impresos: [{ texto: 'Cortex-M4', en: [0, 0], cuerpo: 0.7, tinta: 'claro' }],
    },
    ...encendidas(estado).flatMap(acceso),
  ],
});

/** Los dos recorridos de la lámina, dirección a dirección. */
export const RECORRIDOS = {
  'una-suma-de-una-variable': [0x08000100, 0x20000000, 0x08000102, 'procesador', 0x20000000],
  'encender-una-pata': ['procesador', aliasDelBit(0x40020014, 5), 0x40020014],
} as const;

/** Cómo está en el paso `paso`, contado desde 0, de un recorrido de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): EstadoDelMapa {
  const pasos = Object.entries(RECORRIDOS).find(([id]) => id === recorrido)?.[1];
  const direccion = pasos?.[paso];
  if (direccion === undefined) throw new RangeError(`El mapa no tiene el paso ${paso} de «${recorrido}»`);
  return { direccion };
}
