/**
 * Lo que cambia en la placa de los caminos: las líneas que viajan, lo que hay en la memoria, quién está trabajando y lo
 * que dice el letrero de cada pieza. Lo que está siempre igual va en `placa.ts`, y cada estado, en `casos.ts`.
 */
import { mezclaV } from '#dominio/montaje/algebra.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { cartela, celdas, letra, medidaDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { PASOS, REPOSO } from './casos.ts';
import type { Clase, ConLetrero, EstadoDeCaminos, Linea, Rastro, Sitio, Tema } from './casos.ts';
import {
  ALZA,
  ANILLO,
  bloque,
  BUFER,
  CONTROLADOR,
  DADO,
  DE_PAPEL,
  ENLACE,
  ENLACE_DE_RED_Z,
  FIJO,
  GPU,
  IOMMU,
  L3,
  MEMORIA_Z,
  NUCLEO,
  OTRO,
  PAGINA,
  pistas,
  RED,
  SUELO,
  TAPA,
} from './placa.ts';

export { REPOSO };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<EstadoDeCaminos>(
    PASOS[suRecorrido(PASOS, recorrido)],
    paso,
  )) satisfies EstadoDelPaso<EstadoDeCaminos>;

/* ---- Dentro del procesador ---- */

const HUECOS = 8;
const PASO_DE_HUECO = 1.2;
/** El hueco de escritura del que se habla. Los demás están vacíos. */
const EL_HUECO = 3;
const HUECOS_Z = NUCLEO.z - 2.45;
const LINEA = 64;

/** Los ocho huecos y, mientras se usa uno, sus 64 bytes en fila detrás del chip, de ocho en ocho. */
function huecos(bytes: number): readonly Solido[] {
  const lleno = Math.round((bytes / LINEA) * 255);
  return [
    {
      id: 'bufer-de-escritura',
      pieza: 'bufer-de-escritura',
      forma: 'vaso',
      en: [NUCLEO.x - ((HUECOS - 1) / 2) * PASO_DE_HUECO, SUELO, HUECOS_Z],
      mide: [1, 1.1, 1.7],
      pared: 0.12,
      material: 'silicio',
      tono: 0.6,
      copias: {
        cuantas: [HUECOS, 1, 1],
        paso: [PASO_DE_HUECO, 1, 1],
        luces: Uint8Array.from({ length: HUECOS }, (_, i) => (i === EL_HUECO ? lleno : 0)),
        edicion: lleno,
      },
      ...ALZA.dentro,
    },
    ...(bytes === 0
      ? []
      : celdas('bufer-de-escritura/bytes', 'bufer-de-escritura', {
          celdas: Array.from({ length: 8 }, (_, i) =>
            i * 8 < bytes ? { material: 'dato', luz: 0.9 } : { material: 'papel' },
          ),
          centro: [8, 0, -16.4],
          mide: [1.2, 0.5, 1.4],
        })),
  ];
}

const unidades = (trabaja: boolean): Solido =>
  bloque('nucleo/unidades', 'nucleo', [NUCLEO.x, SUELO, NUCLEO.z - 0.35], [9, 0.5, 1.5], 'silicio', {
    tono: 0.1,
    luz: trabaja ? 0.4 : 0,
    ...ALZA.nucleos,
  });

const TABLA = { x: 15.5, z: 1.2 } as const;
/** Lo que se lee en la tabla: a qué página de la memoria va cada página de las que nombran los dispositivos. */
const FILAS: Readonly<Record<EstadoDeCaminos['tabla'], readonly string[]>> = {
  entera: ['7→49', '8→12'],
  'sin-la-7': ['8→12'],
  guardada: [],
  'nadie-la-mira': [],
};

/** El arco por el que pasa lo que viene de los dispositivos, y su tabla. Si nadie la mira, el arco está levantado. */
function iommu(tabla: EstadoDeCaminos['tabla']): readonly Solido[] {
  const renglones = FILAS[tabla];
  const dintel = DADO + (tabla === 'nadie-la-mira' ? 5 : 2.4);
  return [
    bloque('iommu/dintel', 'iommu', [IOMMU.x, dintel, IOMMU.z], [1, 0.7, 7.8], 'silicio', {
      tono: 0.6,
      ...ALZA.borde,
    }),
    ...(renglones.length === 0
      ? []
      : [
          {
            id: 'iommu/hilo',
            pieza: 'iommu',
            forma: 'hilo',
            en: [IOMMU.x + 0.5, dintel + 0.4, IOMMU.z + 1.4],
            hasta: [TABLA.x - 4, 0.6, TABLA.z],
            radio: 0.09,
            arco: 1.6,
            material: 'cobre',
            ...ALZA.borde,
          } as const,
          ...cartela('iommu/tabla', 'iommu', [TABLA.x, 0, TABLA.z], { renglones, cuerpo: 2.2 }),
        ]),
  ];
}

/* ---- Lo que hay en la memoria ---- */

/** Cómo se ve una línea del búfer, según lo que tenga. */
const COMO_ESTA = {
  '-': { alto: 0.12, luz: 0, tono: 0.2 },
  v: { alto: 0.45, luz: 0, tono: -0.5 },
  n: { alto: 0.85, luz: 0.9, tono: 0 },
} as const;

const esConocida = <T extends object>(tabla: T, letraDe: string): letraDe is Extract<keyof T, string> =>
  Object.hasOwn(tabla, letraDe);

const bufer = (lineas: string): readonly Solido[] =>
  Array.from(lineas).map((cual, i): Solido => {
    if (!esConocida(COMO_ESTA, cual)) throw new RangeError(`No hay líneas de la clase «${cual}»`);
    const { alto, luz, tono } = COMO_ESTA[cual];
    return bloque(
      `bufer/linea-${String(i)}`,
      'bufer',
      [BUFER.x + (i - 3.5) * 1.75, TAPA + 0.2, BUFER.z],
      [1.5, alto, 2.8],
      cual === 'n' ? 'dato' : 'papel',
      { luz, tono, ...DE_PAPEL },
    );
  });

const pagina = ({ pagina: pone, pisada }: EstadoDeCaminos): Solido =>
  bloque('pagina', 'memoria', [PAGINA.x, TAPA, PAGINA.z], [7.2, 0.2, 4.2], pisada ? 'dato' : 'papel', {
    tono: pisada ? 0 : -0.15,
    luz: pisada ? 0.7 : 0,
    impresos: [letra(pone, 1, [0, 1.35], { letra: 'interfaz' })],
    ...DE_PAPEL,
  });

const FICHA = {
  '-': { alto: 0.12, luz: 0, tono: -0.5 },
  l: { alto: 0.8, luz: 0, tono: 0.5 },
  u: { alto: 0.4, luz: 0.9, tono: 0 },
} as const;

/** Las fichas, en círculo. La primera es de la que se habla cuando hay un hilo. */
function anillo({ fichas, ficha }: EstadoDeCaminos): readonly Solido[] {
  const hasta: V3 =
    ficha === 'pagina'
      ? [PAGINA.x + 3.4, TAPA + 0.3, PAGINA.z + 0.2]
      : [BUFER.x + 6.125, TAPA + 0.4, BUFER.z - 0.8];
  return [
    ...Array.from(fichas).map((cual, i): Solido => {
      if (!esConocida(FICHA, cual)) throw new RangeError(`No hay fichas de la clase «${cual}»`);
      const { alto, luz, tono } = FICHA[cual];
      const grados = 180 + (i * 360) / fichas.length;
      const angulo = (grados * Math.PI) / 180;
      return bloque(
        `anillo/ficha-${String(i)}`,
        'anillo',
        [ANILLO.x + Math.cos(angulo) * ANILLO.radio, TAPA + 0.2, ANILLO.z + Math.sin(angulo) * ANILLO.radio],
        [1.5, alto, 1.2],
        cual === 'u' ? 'dato' : 'papel',
        { giro: [0, -grados, 0], tono, luz, ...DE_PAPEL },
      );
    }),
    ...(ficha === null
      ? []
      : [
          {
            id: 'anillo/hilo',
            pieza: 'anillo',
            forma: 'hilo',
            en: [ANILLO.x - ANILLO.radio, TAPA + 0.9, ANILLO.z],
            hasta,
            radio: 0.12,
            arco: ficha === 'pagina' ? 1.1 : 2.6,
            material: 'cobre',
            ...DE_PAPEL,
          } as const,
        ]),
  ];
}

/* ---- Los enlaces y las tarjetas ---- */

const CARRILES = 8;

/**
 * Los carriles de un enlace. De cada uno, un par de cables va y el otro vuelve. El de delante es el que se explica, y va
 * aparte de los demás.
 */
function carriles(id: string, z: number, cuantos: number, llevan: number, suya: string): readonly Solido[] {
  const largo = ENLACE.hasta - ENLACE.desde;
  const delante = z + ((cuantos - 1) * ENLACE.paso) / 2;
  return (['ida', 'vuelta'] as const).flatMap((sentido, i) => {
    const x = (ENLACE.desde + ENLACE.hasta) / 2;
    const corre = (i - 0.5) * 0.36;
    const comun = {
      tono: i === 0 ? 0.2 : -0.2,
      canto: 0.02,
      aparte: [0, 2.4, 0],
      turno: 0.6,
    } as const;
    const cable: V3 = [largo, 0.12, 0.2];
    const cuantosDetras = cuantos - 1;
    const encendidos = i === 0 ? llevan : 0;
    return [
      bloque(`${suya}/${id}/${sentido}`, suya, [x, 0.12, delante + corre], cable, 'cobre', {
        ...comun,
        luz: encendidos > 0 ? 1 : 0,
      }),
      ...(cuantosDetras === 0
        ? []
        : [
            bloque(
              `enlace/${id}/${sentido}`,
              'enlace',
              [x, 0.12, delante - cuantosDetras * ENLACE.paso + corre],
              cable,
              'cobre',
              {
                ...comun,
                copias: {
                  cuantas: [1, 1, cuantosDetras],
                  paso: [1, 1, ENLACE.paso],
                  luces: Uint8Array.from({ length: cuantosDetras }, (_, k) =>
                    k >= cuantos - encendidos ? 255 : 0,
                  ),
                  edicion: encendidos,
                },
              },
            ),
          ]),
    ];
  });
}

const dmaDeRed = (trabaja: boolean): Solido =>
  bloque('dma-de-red', 'dma-de-red', [RED.x - 5.8, 0.3, RED.z - 2.4], [7, 0.9, 5], 'silicio', {
    tono: 0.2,
    luz: trabaja ? 0.45 : 0,
    impresos: [{ texto: 'DMA', en: [-1.3, 1.4], cuerpo: 1.7, tinta: 'tinta' }],
    aparte: [0, 3.5, 0],
    turno: 0.2,
  });

const registros = (timbre: boolean): Solido =>
  bloque('registros-de-red', 'registros-de-red', [RED.x - 7.6, 0.3, RED.z + 3], [1.1, 0.8, 2], 'silicio', {
    tono: 0.45,
    copias: {
      cuantas: [4, 1, 1],
      paso: [1.4, 1, 1],
      luces: Uint8Array.from([0, 0, 0, timbre ? 255 : 0]),
      edicion: timbre ? 1 : 0,
    },
    aparte: [0, 4, 0],
    turno: 0.3,
  });

const aviso = (enElNucleo: boolean): Solido => ({
  ...tarjeta(
    'aviso',
    'aviso',
    enElNucleo ? [NUCLEO.x, SUELO + 2.4, NUCLEO.z + 0.9] : [RED.x + 0.1, 0.3, RED.z + 3.6],
    { renglones: ['ya está'], cuerpo: enElNucleo ? 1.1 : 1, grosor: 0.2, letra: 'interfaz' },
    enElNucleo ? { ...ALZA.nucleos } : { aparte: [0, 5, 0], turno: 0.3 },
  ),
  giro: [enElNucleo ? 70 : 0, 0, 0],
  material: enElNucleo ? 'dato' : 'papel',
  luz: enElNucleo ? 1 : 0,
});

const motorDeCopia = (trabaja: boolean): Solido =>
  bloque('dma-de-gpu', 'dma-de-gpu', [GPU.x - 12.2, 0.3, GPU.z], [6, 0.9, 7], 'silicio', {
    tono: 0.2,
    luz: trabaja ? 0.45 : 0,
    impresos: [{ texto: 'copia', en: [0, 2.3], cuerpo: 1.6, tinta: 'tinta' }],
    aparte: [0, 5, 0],
    turno: 0.2,
  });

const unidadesDeLaGpu = (trabajan: boolean): Solido =>
  bloque(
    'calculo-de-gpu/unidades',
    'calculo-de-gpu',
    [GPU.x - 2.24, 0.9, GPU.z - 2.73],
    [0.5, 0.25, 0.6],
    'silicio',
    {
      tono: 0.5,
      luz: trabajan ? 0.8 : 0,
      canto: 0.03,
      copias: { cuantas: [12, 1, 8], paso: [0.68, 1, 0.78] },
      aparte: [0, 7, 0],
      turno: 0.3,
    },
  );

const memoriaDeGpu = (conDatos: boolean): readonly Solido[] =>
  (['detras', 'delante'] as const).map((lado, i) =>
    bloque(
      `memoria-de-gpu/${lado}`,
      'memoria-de-gpu',
      [GPU.x - 2.7, 0.3, GPU.z + (i * 2 - 1) * 5.2],
      [3.4, 0.7, 2.4],
      'resina',
      {
        luz: conDatos && i === 1 ? 0.8 : 0,
        copias: { cuantas: [3, 1, 1], paso: [4.2, 1, 1] },
        aparte: [0, 3, 0],
        turno: 0.4,
      },
    ),
  );

/* ---- Lo que viaja y lo que se lee ---- */

interface Parada {
  /** Por dónde pasa el rastro. */
  readonly en: V3;
  readonly pieza: string;
  /** Dónde se deja el letrero, si justo ahí taparía algo o lo taparían. */
  readonly letrero?: V3;
  /** Hasta dónde llega el letrero por la derecha. Si es más largo, se corre a la izquierda. */
  readonly tope?: number;
}

/** Cada sitio, encima de su pieza. */
const SITIOS: Readonly<Record<Sitio, Parada>> = {
  nucleo: { en: [NUCLEO.x + 1.6, SUELO + 0.8, NUCLEO.z - 0.35], pieza: 'nucleo' },
  hueco: {
    en: [NUCLEO.x + (EL_HUECO - (HUECOS - 1) / 2) * PASO_DE_HUECO, SUELO + 1.3, HUECOS_Z],
    pieza: 'bufer-de-escritura',
  },
  caches: {
    en: [NUCLEO.x - 3.2, SUELO + 0.9, NUCLEO.z + 2.05],
    pieza: 'caches-propias',
    tope: NUCLEO.x - 0.3,
  },
  'caches-al-lado': { en: [NUCLEO.x + 4.1, SUELO + 0.9, NUCLEO.z + 2.05], pieza: 'caches-propias' },
  'otro-nucleo': { en: [-6.8, SUELO + 0.7, -9.9], pieza: 'procesador' },
  arriba: { en: [L3.x + 4.6, DADO + 0.7, L3.z - 3.1], pieza: 'red-del-chip' },
  abajo: { en: [CONTROLADOR.x + 5, DADO + 0.7, L3.z + 3.1], pieza: 'red-del-chip' },
  izquierda: { en: [L3.x - 9.9, DADO + 0.7, L3.z], pieza: 'red-del-chip' },
  derecha: { en: [L3.x + 9.9, DADO + 0.7, L3.z], pieza: 'red-del-chip' },
  esquina: { en: [L3.x + 9.9, DADO + 0.7, L3.z - 3.1], pieza: 'red-del-chip' },
  compartida: { en: [L3.x + 2.25, DADO + 1.1, L3.z], pieza: 'cache-compartida' },
  controlador: {
    en: [CONTROLADOR.x + 5, DADO + 1, CONTROLADOR.z - 0.8],
    pieza: 'controlador-de-memoria',
  },
  'por-fuera': { en: [IOMMU.x + 2.1, DADO + 1.1, IOMMU.z + 5.6], pieza: 'salida-pcie' },
  'por-detras': { en: [IOMMU.x + 2.1, DADO + 1.1, IOMMU.z - 5.8], pieza: 'salida-pcie' },
  iommu: {
    en: [IOMMU.x, DADO + 1, IOMMU.z - 1.6],
    pieza: 'iommu',
    letrero: [IOMMU.x - 4.3, DADO + 1.6, IOMMU.z - 1.2],
    tope: IOMMU.x - 0.9,
  },
  'delante-de-la-iommu': {
    en: [IOMMU.x + 3, DADO + 1, IOMMU.z - 1.8],
    pieza: 'iommu',
    letrero: [IOMMU.x + 7, DADO + 1.6, IOMMU.z - 2.9],
  },
  salida: {
    en: [IOMMU.x + 2.4, DADO + 1.1, IOMMU.z + 3.6],
    pieza: 'salida-pcie',
    letrero: [IOMMU.x + 6.2, DADO + 1.3, IOMMU.z + 1],
  },
  bufer: { en: [BUFER.x + 2.625, TAPA + 1.2, BUFER.z - 1.2], pieza: 'bufer', tope: BUFER.x + 4 },
  pagina: { en: [PAGINA.x, TAPA + 0.5, PAGINA.z - 0.9], pieza: 'memoria' },
  'enlace-de-red': { en: [13.5, 0.6, ENLACE_DE_RED_Z], pieza: 'enlace' },
  enlace: { en: [15.5, 0.6, GPU.z], pieza: 'enlace' },
  'orilla-de-red': { en: [RED.x - 9.6, 0.6, RED.z + 1.8], pieza: 'tarjeta-de-red' },
  registros: { en: [RED.x - 3.4, 1.4, RED.z + 3], pieza: 'registros-de-red' },
  'dma-de-red': { en: [RED.x - 5.8, 1.5, RED.z - 3.4], pieza: 'dma-de-red' },
  'tarjeta-de-red': { en: [RED.x + 1.6, 1.5, RED.z - 0.6], pieza: 'tarjeta-de-red' },
  fuera: { en: [RED.x + 15, 0.3, RED.z + 1.6], pieza: 'tarjeta-de-red' },
  'dma-de-gpu': { en: [GPU.x - 12.2, 1.5, GPU.z - 0.8], pieza: 'dma-de-gpu' },
  'memoria-de-gpu': { en: [GPU.x - 2.7, 1.3, GPU.z + 5.2], pieza: 'memoria-de-gpu' },
  'calculo-de-gpu': { en: [GPU.x + 1.5, 1.6, GPU.z], pieza: 'calculo-de-gpu' },
  conexion: { en: [-25.5, 0.6, -3], pieza: 'conexion-entre-zocalos' },
  'otro-procesador': { en: [OTRO.x, DADO + 1.1, OTRO.z], pieza: 'otro-procesador' },
  'memoria-lejana': { en: [OTRO.x, TAPA + 0.5, MEMORIA_Z + 0.6], pieza: 'memoria-lejana' },
};

/** Los bytes van encendidos, los que ya no valen van a oscuras, y lo que solo se pide, en blanco. */
const COMO_VA = {
  dato: { material: 'dato', luz: 1 },
  vieja: { material: 'papel', tono: -0.5 },
  peticion: { material: 'papel' },
} as const satisfies Readonly<Record<Clase, Pick<Solido, 'material' | 'luz' | 'tono'>>>;

type Mas = Pick<Solido, 'material' | 'luz' | 'tono'>;

/** Lo que se echan hacia atrás los carteles que vuelan, en grados. */
const ECHADO = 30;
/** El radio del rastro de unos bytes. El de lo que solo se pide es menor. */
const GRUESO = 0.18;

interface Cartel {
  readonly en: V3;
  readonly pone: string;
  readonly cuerpo: number;
}

/** Un cartel que vuela por encima, echado hacia quien lee. */
const volando = (id: string, pieza: string, { en: [x, y, z], pone, cuerpo }: Cartel, como: Mas): Solido =>
  tarjeta(
    id,
    pieza,
    [x, y + 0.7, z],
    { renglones: [pone], cuerpo, grosor: 0.4, material: como.material },
    { ...como, giro: [ECHADO, 0, 0] },
  );

/** El cartel de una línea. Los que van sobre los núcleos quedan más lejos, y su letra es algo mayor. */
function cartelDe({ en: sitio, pone }: Pick<Linea, 'en' | 'pone'>): Cartel {
  const { en, letrero = en, tope = Infinity } = SITIOS[sitio];
  const [x, y, z] = letrero;
  const cuerpo = z < 0 ? 1.5 : 1.3;
  const [ancho] = medidaDe({ renglones: [pone], cuerpo });
  return { en: [Math.min(x, tope - ancho / 2), y, z], pone, cuerpo };
}

const viajera = (linea: Linea): Solido =>
  volando(`linea/${linea.id}`, linea.pieza ?? SITIOS[linea.en].pieza, cartelDe(linea), COMO_VA[linea.clase]);

/**
 * De un sitio hacia otro, lo que falta para salir de debajo del cartel que tenga encima el primero, de 0 a 1. El rastro
 * empieza y acaba en el borde de los carteles, y así no cruza ninguna letra.
 */
function bajoElCartel(desde: V3, hacia: V3, cartel: Linea | undefined): number {
  if (cartel === undefined || SITIOS[cartel.en].letrero !== undefined) return 0;
  const { en, pone, cuerpo } = cartelDe(cartel);
  const [ancho, fondo] = medidaDe({ renglones: [pone], cuerpo });
  const alBorde = (eje: 0 | 2, medio: number): number => {
    const va = hacia[eje] - desde[eje];
    return va === 0 ? Infinity : (en[eje] - desde[eje] + Math.sign(va) * (medio + GRUESO)) / va;
  };
  const deFrente = (fondo / 2) * Math.cos((ECHADO * Math.PI) / 180);
  return Math.min(1, alBorde(0, ancho / 2), alBorde(2, deFrente));
}

/** El camino que se acaba de hacer, de un sitio al siguiente. */
function rastro({ id, por, clase, pieza }: Rastro, lineas: readonly Linea[]): readonly Solido[] {
  const ultimo = por.at(-1);
  const suya = pieza ?? (ultimo === undefined ? '' : SITIOS[ultimo].pieza);
  const encimaDe = (sitio: Sitio): Linea | undefined => lineas.find((una) => una.en === sitio);
  return por.slice(1).flatMap((sitio, i): readonly Solido[] => {
    const antes = por[i] ?? sitio;
    const [a, b] = [SITIOS[antes].en, SITIOS[sitio].en];
    const [quita, sobra] = [bajoElCartel(a, b, encimaDe(antes)), bajoElCartel(b, a, encimaDe(sitio))];
    if (quita + sobra >= 1) return [];
    const [en, hasta] = [mezclaV(a, b, quita), mezclaV(b, a, sobra)];
    const largo = Math.hypot(hasta[0] - en[0], hasta[2] - en[2]);
    return [
      {
        id: `rastro/${id}/${String(i)}`,
        pieza: suya,
        forma: 'hilo',
        en,
        hasta,
        radio: clase === 'dato' ? GRUESO : 0.13,
        arco: Math.min(1.5, largo * 0.12),
        ...COMO_VA[clase],
        ...(clase === 'dato' && { luz: 0.6 }),
      },
    ];
  });
}

/** El hilo del que se habla, encima del núcleo en el que corre. */
const hiloEn = (donde: EstadoDeCaminos['hilo']): readonly Solido[] =>
  donde === null
    ? []
    : [
        volando(
          'hilo',
          donde === 'aqui' ? 'nucleo' : 'otro-procesador',
          {
            en:
              donde === 'aqui'
                ? [NUCLEO.x - 2.6, SUELO + 0.6, NUCLEO.z - 0.35]
                : [OTRO.x, SUELO, OTRO.z - 3.4],
            pone: 'hilo',
            cuerpo: 1.65,
          },
          { material: 'oro', tono: 0.4 },
        ),
      ];

interface Letrero extends Pick<Parada, 'en' | 'tope'> {
  readonly cuerpo?: number;
}

/** Dónde se apoya el letrero de cada pieza: detrás de ella o delante, sobre la placa, para que no tape nada. */
const LETREROS: Readonly<Record<ConLetrero, Letrero>> = {
  nucleo: { en: [-6.2, 0, -16.7], cuerpo: 1.7, tope: -4.9 },
  'bufer-de-escritura': { en: [8, 0, -19.2], cuerpo: 1.75 },
  'controlador-de-memoria': { en: [-24, 0, 4], cuerpo: 1.8, tope: -19.7 },
  memoria: { en: [PAGINA.x, 0, 20.4], cuerpo: 1.8 },
  'otro-procesador': { en: [OTRO.x, 0, -13.8] },
  'memoria-lejana': { en: [OTRO.x, 0, 21] },
  enlace: { en: [13.6, 0, -16.7] },
  carril: { en: [13.6, 0, -16.7] },
  'registros-de-red': { en: [RED.x - 5.5, 0, 18.8], cuerpo: 1.7 },
  'tarjeta-de-red': { en: [RED.x + 6, 0, 18.8] },
  anillo: { en: [7, 0, 20.4] },
  bufer: { en: [BUFER.x, 0, 20.4] },
  gpu: { en: [GPU.x - 10.5, 0, 3.4], cuerpo: 1.8 },
};

const letreros = (dice: EstadoDeCaminos['dice']): readonly Solido[] =>
  Object.entries(LETREROS).flatMap(
    ([
      pieza,
      {
        en: [x, y, z],
        cuerpo = 1.6,
        tope = Infinity,
      },
    ]) => {
      const pone = esConocida(LETREROS, pieza) ? (dice[pieza] ?? '') : '';
      if (pone === '') return [];
      const que = { renglones: [pone], cuerpo };
      const [ancho] = medidaDe(que);
      return cartela(`${pieza}/letrero`, pieza, [Math.min(x, tope - ancho / 2), y, z], que);
    },
  );

/** Los nombres que se leen según de qué se hable. Los de las piezas que no toman parte se callan. */
const NOMBRES: Readonly<Record<Exclude<Tema, 'todo'>, readonly string[]>> = {
  nucleo: ['caches-propias/l1', 'caches-propias/l2'],
  copia: ['controlador-de-memoria', 'caches-propias/l1', 'caches-propias/l2'],
  lejos: ['procesador', 'otro-procesador'],
  alli: ['otro-procesador'],
  red: ['dma-de-red', 'tarjeta-de-red'],
  motor: ['dma-de-red'],
  grafica: ['gpu', 'dma-de-gpu'],
};
const CON_NOMBRE = new Set(Object.values(NOMBRES).flat());

/** Por dónde pasa lo que taparía a medias el nombre de una caché. */
const LO_TAPAN: Readonly<Record<string, readonly Sitio[]>> = {
  'caches-propias/l1': ['caches', 'arriba'],
  'caches-propias/l2': ['caches-al-lado'],
};

/** El aviso está en blanco hasta que la tarjeta lo manda. Y un nombre a medias no se lee: o se ve entero, o se calla. */
function seCalla(id: string, { tema, aviso: donde, lineas, rastros }: EstadoDeCaminos): boolean {
  if (tema === 'todo') return id === 'procesador';
  if (id === 'aviso') return donde === 'tarjeta';
  if (!CON_NOMBRE.has(id)) return false;
  if (!NOMBRES[tema].includes(id)) return true;
  const ocupados = [...lineas.map(({ en }) => en), ...rastros.flatMap(({ por }) => por)];
  return (LO_TAPAN[id] ?? []).some((sitio) => ocupados.includes(sitio));
}

export function montaje(estado: EstadoDeCaminos): Montaje {
  const { lineas, rastros, trabajan, dice } = estado;
  const enLaGpu = lineas.some(({ en }) => en === 'memoria-de-gpu' || en === 'calculo-de-gpu');
  const porLaRed = rastros.some(({ por }) => por.includes('enlace-de-red') && por.includes('dma-de-red'));
  const solidos = [
    ...FIJO,
    ...huecos(estado.hueco),
    unidades(trabajan.includes('nucleo')),
    ...iommu(estado.tabla),
    ...bufer(estado.bufer),
    pagina(estado),
    ...anillo(estado),
    pistas('gpu', GPU.z, CARRILES),
    ...carriles('gpu', GPU.z, CARRILES, estado.carriles, 'carril'),
    ...carriles('red', ENLACE_DE_RED_Z, 1, porLaRed ? 1 : 0, 'enlace'),
    dmaDeRed(trabajan.includes('dma-de-red')),
    registros(
      rastros.some(({ por }) => por.at(-1) === 'registros') || dice['registros-de-red'] !== undefined,
    ),
    aviso(estado.aviso === 'nucleo'),
    motorDeCopia(trabajan.includes('dma-de-gpu')),
    unidadesDeLaGpu(trabajan.includes('calculo-de-gpu')),
    ...memoriaDeGpu(enLaGpu),
    ...hiloEn(estado.hilo),
    ...rastros.flatMap((uno) => rastro(uno, lineas)),
    ...lineas.map(viajera),
    ...letreros(dice),
  ];
  return {
    metros: 0.01,
    pose: { mira: [3, 0, 2], distancia: 134, grados: -10, altura: 46 },
    solidos: solidos.map((solido) => (seCalla(solido.id, estado) ? { ...solido, impresos: [] } : solido)),
  };
}
