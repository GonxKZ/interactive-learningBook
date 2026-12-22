/**
 * Cinco hojas de papel, una por cada forma que toma el programa, y entre dos hojas el programa que hace la
 * siguiente, que es un arco por el que pasa el papel.
 *
 * El largo de cada hoja es lo que ocupa su archivo, a 800 bytes por centímetro, y en cada una hay una tira encendida
 * donde está la primera llamada a `printf`. Los sitios y los tamaños son los de `ejemplos/leer-un-programa/etapas`.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Las hojas empiezan delante y se alejan.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Cuántas etapas se han hecho, de 0 (solo hay texto) a 5 (el programa está en marcha). */
export interface Estado {
  readonly hechas: 0 | 1 | 2 | 3 | 4 | 5;
}

export const REPOSO: Estado = { hechas: 5 };

const BYTES_POR_UNIDAD = 800;
const ANCHO = 5;
const ENTRE_HOJAS = 8.4;
const FRENTE = 6;

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  /** Posición en el archivo. */
  readonly desde: number;
  readonly hasta: number;
  readonly tono: number;
  /** Los que caen en el mismo sitio se reparten el ancho de la hoja. */
  readonly lado?: 1 | -1;
}

interface Archivo {
  readonly pieza: string;
  readonly nombre: string;
  readonly bytes: number;
  /** Dónde está la llamada y qué se lee ahí. */
  readonly llamada: {
    readonly pieza: string;
    readonly en: number;
    readonly texto: string;
  };
  readonly trozos: readonly Trozo[];
}

export const ARCHIVOS: readonly Archivo[] = [
  {
    pieza: 'fuente',
    nombre: 'particulas.c',
    bytes: 2614,
    llamada: { pieza: 'fuente/llamada', en: 761, texto: 'printf(…)' },
    trozos: [],
  },
  {
    pieza: 'preprocesado',
    nombre: 'particulas.i',
    bytes: 16_955,
    llamada: { pieza: 'preprocesado/llamada', en: 15_453, texto: 'printf(…)' },
    trozos: [{ id: 'cabecera', pieza: 'preprocesado/cabecera', desde: 0, hasta: 14_993, tono: -0.35 }],
  },
  {
    pieza: 'ensamblador',
    nombre: 'particulas.s',
    bytes: 6390,
    llamada: { pieza: 'ensamblador/llamada', en: 1200, texto: 'call printf' },
    trozos: [],
  },
  {
    pieza: 'objeto',
    nombre: 'particulas.o',
    bytes: 3352,
    llamada: { pieza: 'objeto/hueco', en: 0x40 + 0x9e, texto: 'e8 00 00 00 00' },
    trozos: [{ id: 'notas', pieza: 'objeto/nota', desde: 0x710, hasta: 0x8c0, tono: -0.5 }],
  },
  {
    pieza: 'ejecutable',
    nombre: 'particulas',
    bytes: 16_104,
    llamada: { pieza: 'ejecutable/llamada', en: 0x1207, texto: 'e8 64 fe ff ff' },
    trozos: [
      {
        id: 'parada',
        pieza: 'ejecutable/parada',
        desde: 0x1020,
        hasta: 0x1080,
        tono: -0.6,
        lado: 1,
      },
      {
        id: 'arranque',
        pieza: 'ejecutable/arranque',
        desde: 0x1080,
        hasta: 0x10b0,
        tono: 0.6,
        lado: -1,
      },
    ],
  },
];

const PROGRAMAS = [
  { pieza: 'preprocesador', rotulo: 'preprocesador' },
  { pieza: 'compilador', rotulo: 'compilador' },
  { pieza: 'programa-ensamblador', rotulo: 'ensamblador' },
  { pieza: 'enlazador', rotulo: 'enlazador' },
] as const;

const xDe = (lugar: number): number => (lugar - (ARCHIVOS.length - 1) / 2) * ENTRE_HOJAS - 2;
const zDe = (byte: number): number => FRENTE - byte / BYTES_POR_UNIDAD;
/** La tira empieza en su byte y sigue hacia el fondo, como todo lo que hay en la hoja. */
const FONDO_DE_LA_TIRA = 0.9;
const zDeLaTira = (byte: number): number => zDe(byte) - FONDO_DE_LA_TIRA / 2;
/** Lo que suben las tiras al separarse. Los hilos suben lo mismo, y así no se sueltan. */
const SUBE_LA_TIRA: V3 = [0, 3.4, 0];
/** Dónde está cada arco. El último se corre a la izquierda para no tapar la tira del ejecutable. */
const xDelArco = (lugar: number): number =>
  (xDe(lugar) + xDe(lugar + 1)) / 2 - (lugar === PROGRAMAS.length - 1 ? 0.7 : 0);
const Z_DEL_ARCO = 2.4;
/** La biblioteca sube con la parada: las une un hilo. */
const SUBE_LA_PARADA: V3 = [0, 2, 0];
const turnoDe = (lugar: number): number => lugar / (ARCHIVOS.length + 1);

/** Un trozo de menos de medio centímetro no se podría coger: se le da ese fondo y sobresale por los lados. */
const FONDO_QUE_SE_COGE = 0.5;

function hoja({ pieza, nombre, bytes, llamada, trozos }: Archivo, lugar: number): readonly Solido[] {
  const x = xDe(lugar);
  const largo = bytes / BYTES_POR_UNIDAD;
  const turno = turnoDe(lugar);
  const rotulo: Impreso = { texto: nombre, en: [0, 0], cuerpo: 0.75, letra: 'codigo' };
  return [
    {
      id: `hoja-${pieza}`,
      pieza,
      forma: 'caja',
      en: [x, 0, FRENTE - largo / 2],
      mide: [ANCHO, 0.12, largo],
      material: 'papel',
      aparte: [0, 0.6, 0],
      turno,
    },
    {
      id: `rotulo-${pieza}`,
      pieza,
      forma: 'caja',
      en: [x, 0, FRENTE + 1],
      mide: [ANCHO + 1.4, 0.12, 1.3],
      material: 'papel',
      tono: 0.4,
      impresos: [rotulo],
      aparte: [0, 0.6, 1],
      turno,
    },
    ...trozos.map((trozo): Solido => ({
      id: `trozo-${trozo.id}`,
      pieza: trozo.pieza,
      forma: 'caja',
      en: [x + (trozo.lado ?? 0) * 1.2, 0.12, (zDe(trozo.desde) + zDe(trozo.hasta)) / 2],
      mide: [
        trozo.lado === undefined ? ANCHO - 0.4 : 2.2,
        0.1,
        Math.max(FONDO_QUE_SE_COGE, (trozo.hasta - trozo.desde) / BYTES_POR_UNIDAD),
      ],
      material: 'papel',
      tono: trozo.tono,
      aparte: trozo.id === 'parada' ? SUBE_LA_PARADA : [0, 2, 0],
      turno: turno + 0.05,
    })),
    {
      id: `llamada-${pieza}`,
      pieza: llamada.pieza,
      forma: 'caja',
      en: [x, 0.24, zDeLaTira(llamada.en)],
      mide: [ANCHO + 0.6, 0.14, FONDO_DE_LA_TIRA],
      material: 'dato',
      luz: 1,
      impresos: [{ texto: llamada.texto, en: [0, 0], cuerpo: 0.6, letra: 'codigo' }],
      aparte: SUBE_LA_TIRA,
      turno: turno + 0.1,
    },
  ];
}

const SALE: V3 = [0, 0, 6];

/** Dos patas y un dintel de cartón. El papel entra por la izquierda y sale por la derecha. */
function arco({ pieza, rotulo }: (typeof PROGRAMAS)[number], lugar: number): readonly Solido[] {
  const x = xDelArco(lugar);
  const comun = {
    pieza,
    material: 'carton',
    aparte: SALE,
    turno: turnoDe(lugar) + 0.12,
  } as const;
  const pata = (lado: 1 | -1): Solido => ({
    ...comun,
    id: `${pieza}-pata-${lado === 1 ? 'delante' : 'detras'}`,
    forma: 'caja',
    en: [x, 0, 2.4 + lado * 2.6],
    mide: [1.2, 3, 0.4],
  });
  return [
    pata(1),
    pata(-1),
    {
      ...comun,
      id: `${pieza}-dintel`,
      forma: 'caja',
      en: [x, 3, 2.4],
      mide: [2, 0.35, 5.8],
      tono: 0.2,
    },
    // El nombre va a lo largo del dintel, como en el lomo de un libro. De través no cabe.
    {
      ...comun,
      id: `${pieza}-nombre`,
      forma: 'caja',
      en: [x, 3.35, 2.4],
      giro: [0, 90, 0],
      mide: [5.4, 0.06, 1.4],
      material: 'papel',
      impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 0.8 }],
    },
  ];
}

/** El camino de la llamada, de una hoja a la siguiente, por el hueco del arco. */
function camino(lugar: number): readonly Solido[] {
  const [de, a] = [ARCHIVOS[lugar], ARCHIVOS[lugar + 1]];
  if (de === undefined || a === undefined) return [];
  const [y, x] = [0.34, xDelArco(lugar)];
  // Va hasta el arco, lo cruza por el medio y sigue. En línea recta atravesaría una pata.
  const puntos: readonly V3[] = [
    [xDe(lugar) + ANCHO / 2 + 0.3, y, zDeLaTira(de.llamada.en)],
    [x - 1.1, y, Z_DEL_ARCO],
    [x + 1.1, y, Z_DEL_ARCO],
    [xDe(lugar + 1) - ANCHO / 2 - 0.3, y, zDeLaTira(a.llamada.en)],
  ];
  return puntos.slice(1).map((hasta, i): Solido => ({
    id: `camino-${String(lugar)}-${String(i)}`,
    pieza: a.llamada.pieza,
    forma: 'hilo',
    en: puntos[i] ?? hasta,
    hasta,
    radio: 0.07,
    arco: 0,
    material: 'dato',
    luz: 0.8,
    aparte: SUBE_LA_TIRA,
    turno: turnoDe(lugar + 1) + 0.1,
  }));
}

const X_DE_LA_BIBLIOTECA = xDe(ARCHIVOS.length - 1) + 8;

/** El tomo de la biblioteca, que ya estaba ahí, y el hilo que la parada tiende hasta él al arrancar. */
function biblioteca(enMarcha: boolean): readonly Solido[] {
  const tomo: Solido = {
    id: 'biblioteca',
    pieza: 'biblioteca',
    forma: 'caja',
    en: [X_DE_LA_BIBLIOTECA, 0, 0],
    mide: [4.4, 2.4, 7],
    material: 'papel',
    tono: -0.3,
    impresos: [
      { texto: 'libc.so.6', en: [0, -0.6], cuerpo: 0.8, letra: 'codigo' },
      { texto: 'printf', en: [0, 1], cuerpo: 0.7, letra: 'codigo', tinta: 'acento' },
    ],
    aparte: SUBE_LA_PARADA,
    turno: 0.95,
  };
  if (!enMarcha) return [tomo];
  return [
    tomo,
    {
      id: 'salto-a-la-biblioteca',
      pieza: 'ejecutable/parada',
      forma: 'hilo',
      en: [xDe(ARCHIVOS.length - 1) + ANCHO / 2 - 0.2, 0.3, zDe(0x1070)],
      hasta: [X_DE_LA_BIBLIOTECA - 2.2, 2.4, 0.5],
      radio: 0.09,
      arco: 1.6,
      material: 'dato',
      luz: 1,
      aparte: SUBE_LA_PARADA,
      turno: 0.95,
    },
  ];
}

export function montaje({ hechas }: Estado): Montaje {
  const hojas = Math.min(ARCHIVOS.length, hechas + 1);
  return {
    metros: 0.01,
    pose: { mira: [1.8, 0, -3], distancia: 87, grados: -8, altura: 44 },
    solidos: [
      ...ARCHIVOS.slice(0, hojas).flatMap(hoja),
      ...PROGRAMAS.flatMap(arco),
      ...Array.from({ length: hojas - 1 }, (_, lugar) => camino(lugar)).flat(),
      ...biblioteca(hechas === 5),
    ],
  };
}

const HECHAS: Readonly<Record<string, readonly Estado['hechas'][]>> = {
  'una-llamada': [0, 1, 1, 2, 3, 3, 4, 5, 5],
  'los-archivos': [0, 1, 2, 3, 4],
};

/** En qué estado está el dibujo en cada paso de los recorridos: cada hoja aparece cuando se cuenta. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const hechas = HECHAS[recorrido]?.[paso];
  if (hechas === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return { hechas };
}
