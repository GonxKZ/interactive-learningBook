/**
 * Un núcleo de Zen 4 con su TLB, y detrás la memoria con las tablas y el dato.
 *
 * Los circuitos son de silicio y lo que está guardado en ellos, de papel: cada traducción es una ficha metida en
 * su ranura, y son las que hay de verdad, 72 delante y 3072 detrás, en 128 filas de 24. Una ficha está fuera,
 * ampliada, para leer sus campos. Cuando la traducción falta, esa ficha empieza encima de la última tabla y viaja
 * hasta la TLB en el paso en que se apunta.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'acierto' | 'fallo';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const INICIAL: Estado = { recorrido: 'acierto', paso: null };

type Punto = readonly [x: number, y: number, z: number];

interface Comun {
  readonly id: string;
  readonly pieza: string;
  readonly en: Punto;
  readonly material: 'papel' | 'carton' | 'silicio' | 'cobre' | 'dato';
  readonly tono?: number;
  readonly luz?: number;
  readonly aparte?: Punto;
  readonly turno: number;
  readonly copias?: { readonly cuantas: Punto; readonly paso: Punto; readonly menos?: Punto };
  readonly impresos?: readonly {
    readonly texto: string;
    readonly en: readonly [x: number, z: number];
    readonly cuerpo: number;
    readonly letra: 'codigo';
  }[];
}

/** Los dos tipos de sólido que usa esta lámina, con los nombres del motor. */
type Solido = Comun &
  (
    | { readonly forma: 'caja'; readonly mide: Punto }
    | { readonly forma: 'hilo'; readonly hasta: Punto; readonly radio: number; readonly arco: number }
  );

const impreso = (texto: string, cuerpo: number) => [
  { texto, en: [0, 0] as const, cuerpo, letra: 'codigo' as const },
];

/** La dirección, a medio centímetro por bit. */
const BIT = 0.5;
const DIRECCION: readonly Solido[] = [
  {
    id: 'tira',
    pieza: 'direccion',
    forma: 'caja',
    en: [-8, 0, 14],
    mide: [48 * BIT + 0.8, 0.15, 3],
    material: 'carton',
    turno: 0,
  },
  {
    id: 'tira-pagina',
    pieza: 'direccion/pagina',
    forma: 'caja',
    en: [-11, 0.15, 14],
    mide: [36 * BIT, 0.2, 2.2],
    material: 'papel',
    tono: 0.2,
    aparte: [-0.8, 0.8, 0],
    turno: 0.05,
    impresos: impreso('página 7', 1.1),
  },
  {
    id: 'tira-desplazamiento',
    pieza: 'direccion/desplazamiento',
    forma: 'caja',
    en: [1, 0.15, 14],
    mide: [12 * BIT, 0.2, 2.2],
    material: 'papel',
    tono: -0.3,
    aparte: [1.6, 0.8, 0],
    turno: 0.05,
    impresos: impreso('byte 0', 0.9),
  },
];

const SUELO = 0.6;
const NUCLEO: Solido = {
  id: 'dado',
  pieza: 'nucleo',
  forma: 'caja',
  en: [-4, 0, 1],
  mide: [40, SUELO, 19],
  material: 'silicio',
  tono: -0.3,
  turno: 0.1,
};

const ENTRADAS = 72;
/** La que falta en su ranura, porque es la que se enseña abierta. */
const LA_ABIERTA = 35;
const RANURA = 0.32;
const DELANTE = 6.5;
const PRIMERA_RANURA = -8 - ((ENTRADAS - 1) * RANURA) / 2;

const TLB_1: readonly Solido[] = [
  {
    id: 'peine',
    pieza: 'nucleo/tlb-1',
    forma: 'caja',
    en: [-8, SUELO, DELANTE],
    mide: [ENTRADAS * RANURA + 0.8, 0.4, 3.2],
    material: 'silicio',
    tono: 0.3,
    aparte: [0, 2, 0],
    turno: 0.2,
  },
  {
    id: 'fichas',
    pieza: 'nucleo/tlb-1',
    forma: 'caja',
    en: [PRIMERA_RANURA, SUELO + 0.4, DELANTE],
    mide: [0.12, 1.5, 2.6],
    material: 'papel',
    copias: { cuantas: [ENTRADAS, 1, 1], paso: [RANURA, 0, 0], menos: [LA_ABIERTA, 0, 0] },
    aparte: [0, 3.6, 0],
    turno: 0.25,
  },
];

const CONJUNTOS = 128;
const VIAS = 24;
const TLB_2: readonly Solido[] = [
  {
    id: 'peine-grande',
    pieza: 'nucleo/tlb-2',
    forma: 'caja',
    en: [-8, SUELO, -1],
    mide: [22, 0.3, 5.2],
    material: 'silicio',
    tono: 0.15,
    aparte: [0, 1.4, 0],
    turno: 0.4,
  },
  {
    id: 'fichas-de-detras',
    pieza: 'nucleo/tlb-2',
    forma: 'caja',
    en: [-8 - ((CONJUNTOS - 1) * 0.165) / 2, SUELO + 0.3, -1 - ((VIAS - 1) * 0.2) / 2],
    mide: [0.1, 0.45, 0.13],
    material: 'papel',
    copias: { cuantas: [CONJUNTOS, 1, VIAS], paso: [0.165, 0, 0.2] },
    aparte: [0, 2.6, 0],
    turno: 0.45,
  },
];

const PARA_RECORRER: readonly Solido[] = [
  {
    id: 'recorredores',
    pieza: 'nucleo/recorredor',
    forma: 'caja',
    en: [7, SUELO, 2],
    mide: [2, 0.9, 1.8],
    material: 'silicio',
    tono: 0.5,
    copias: { cuantas: [3, 1, 2], paso: [2.6, 0, 2.4] },
    aparte: [0, 2.2, 0],
    turno: 0.55,
  },
  {
    id: 'niveles-guardados',
    pieza: 'nucleo/cache-de-niveles',
    forma: 'caja',
    en: [6.4, SUELO, -4.6],
    mide: [0.2, 0.7, 0.4],
    material: 'papel',
    tono: -0.2,
    copias: { cuantas: [16, 1, 4], paso: [0.46, 0, 0.7] },
    aparte: [0, 2.2, 0],
    turno: 0.6,
  },
  {
    id: 'cr3',
    pieza: 'nucleo/cr3',
    forma: 'caja',
    en: [11, SUELO, 7.6],
    mide: [6, 0.5, 1.4],
    material: 'silicio',
    tono: 0.7,
    aparte: [0, 1.6, 0],
    turno: 0.65,
    impresos: impreso('CR3', 0.9),
  },
];

const FONDO = -19;
const NIVELES = 4;
const HOJA = 5.4;
const TAPETE = 0.3;
const sitioDeLaTabla = (nivel: number): number => -20 + nivel * 7;
const SITIO_DEL_MARCO = 14;

/** Cada tabla ocupa una página, con sus 512 entradas en 32 filas de 16. */
const TABLAS: readonly Solido[] = Array.from({ length: NIVELES }, (_, nivel) => nivel).flatMap(
  (nivel): readonly Solido[] => {
    const x = sitioDeLaTabla(nivel);
    const siguiente = nivel + 1 < NIVELES ? sitioDeLaTabla(nivel + 1) : SITIO_DEL_MARCO;
    const turno = 0.75 + 0.03 * nivel;
    const aparte: Punto = [0, 1.5 + nivel, 0];
    return [
      {
        id: `tabla-${String(nivel)}`,
        pieza: 'memoria/tablas',
        forma: 'caja',
        en: [x, TAPETE, FONDO],
        mide: [HOJA, 0.12, HOJA],
        material: 'papel',
        aparte,
        turno,
      },
      {
        id: `entradas-${String(nivel)}`,
        pieza: 'memoria/tablas',
        forma: 'caja',
        en: [x - (15 * 0.32) / 2, TAPETE + 0.12, FONDO - (31 * 0.16) / 2],
        mide: [0.26, 0.06, 0.1],
        material: 'carton',
        tono: -0.2,
        copias: { cuantas: [16, 1, 32], paso: [0.32, 0, 0.16] },
        aparte,
        turno,
      },
      {
        id: `hilo-${String(nivel)}`,
        pieza: 'memoria/tablas',
        forma: 'hilo',
        en: [x + 1, TAPETE + 0.2, FONDO],
        hasta: [siguiente - HOJA / 2, TAPETE + 0.2, FONDO],
        radio: 0.06,
        arco: 1.4,
        material: 'papel',
        aparte,
        turno,
      },
    ];
  },
);

const MEMORIA: readonly Solido[] = [
  {
    id: 'tapete',
    pieza: 'memoria',
    forma: 'caja',
    en: [-3, 0, FONDO],
    mide: [42, TAPETE, 8],
    material: 'carton',
    turno: 0.7,
  },
  ...TABLAS,
  {
    id: 'marco',
    pieza: 'memoria/marco',
    forma: 'caja',
    en: [SITIO_DEL_MARCO, TAPETE, FONDO],
    mide: [HOJA, 0.12, HOJA],
    material: 'papel',
    tono: 0.4,
    aparte: [0, 1.5, 0],
    turno: 0.95,
  },
  {
    // El entero de cuatro bytes que se quería leer, en una página de 64 líneas de 64 bytes.
    id: 'dato',
    pieza: 'memoria/marco',
    forma: 'caja',
    en: [SITIO_DEL_MARCO - HOJA / 2 + 0.4, TAPETE + 0.12, FONDO - HOJA / 2 + 0.3],
    mide: [0.5, 0.25, 0.25],
    material: 'dato',
    aparte: [0, 2.4, 0],
    turno: 1,
  },
];

const HILOS: readonly Solido[] = [
  {
    id: 'hilo-de-la-pagina',
    pieza: 'direccion/pagina',
    forma: 'hilo',
    en: [-11, 0.4, 13],
    hasta: [-8, SUELO + 0.5, DELANTE + 1.6],
    radio: 0.08,
    arco: 1,
    material: 'papel',
    turno: 0.05,
  },
  {
    id: 'hilo-del-desplazamiento',
    pieza: 'direccion/desplazamiento',
    forma: 'hilo',
    en: [4, 0.4, 14],
    hasta: [SITIO_DEL_MARCO - HOJA / 2 + 0.4, TAPETE + 0.4, FONDO - HOJA / 2 + 0.3],
    radio: 0.08,
    arco: 9,
    material: 'papel',
    tono: -0.3,
    turno: 0.05,
  },
  {
    id: 'hilo-de-cr3',
    pieza: 'nucleo/cr3',
    forma: 'hilo',
    en: [11, SUELO + 0.6, 7],
    hasta: [sitioDeLaTabla(0), TAPETE + 0.2, FONDO + HOJA / 2],
    radio: 0.06,
    arco: 7,
    material: 'papel',
    turno: 0.65,
  },
];

/**
 * La ficha abierta. Página, espacio y marco miden según sus bits: 36, 12 y los 40 que como mucho admite la
 * arquitectura. Los permisos y el bit global están agrandados para poder cogerlos.
 */
const CAMPOS = [
  { nombre: 'etiqueta', ancho: 4.32, texto: '7' },
  { nombre: 'espacio', ancho: 1.44, texto: '3' },
  { nombre: 'marco', ancho: 4.8, texto: '52' },
  { nombre: 'permisos', ancho: 1.6, texto: 'rw-' },
  { nombre: 'global', ancho: 0.8, texto: '0' },
] as const;
const ANCHO_DE_LA_FICHA = CAMPOS.reduce((suma, { ancho }) => suma + ancho, 0) + 0.4;
/** El paso del recorrido «fallo» en el que la traducción queda apuntada en la TLB. */
const SE_APUNTA = 6;

function ficha({ recorrido, paso }: Estado): readonly Solido[] {
  const [x, y, z]: Punto =
    recorrido === 'fallo' && paso !== null && paso < SE_APUNTA
      ? [sitioDeLaTabla(NIVELES - 1), 3, FONDO]
      : [-8, 4.6, DELANTE];
  let borde = x - ANCHO_DE_LA_FICHA / 2 + 0.2;
  const campos = CAMPOS.map(({ nombre, ancho, texto }, lugar): Solido => {
    const centro = borde + ancho / 2;
    borde += ancho;
    return {
      id: `ficha-${nombre}`,
      pieza: `nucleo/tlb-1/entrada/${nombre}`,
      forma: 'caja',
      en: [centro, y + 0.12, z],
      mide: [ancho - 0.12, 0.18, 1.9],
      material: 'papel',
      tono: lugar % 2 === 0 ? 0.25 : -0.25,
      aparte: [(lugar - 2) * 0.5, 1.2 + 0.4 * lugar, 0],
      turno: 0.31 + 0.015 * lugar,
      impresos: impreso(texto, 0.8),
    };
  });
  return [
    {
      id: 'ficha',
      pieza: 'nucleo/tlb-1/entrada',
      forma: 'caja',
      en: [x, y, z],
      mide: [ANCHO_DE_LA_FICHA, 0.12, 2.3],
      material: 'papel',
      aparte: [0, 0.8, 0],
      turno: 0.3,
    },
    ...campos,
    {
      id: 'hilo-del-marco',
      pieza: 'nucleo/tlb-1/entrada/marco',
      forma: 'hilo',
      en: [x + 1.4, y + 0.3, z],
      hasta: [SITIO_DEL_MARCO, TAPETE + 0.2, FONDO + HOJA / 2],
      radio: 0.08,
      arco: 5,
      material: 'papel',
      turno: 0.35,
    },
  ];
}

const QUIETOS: readonly Solido[] = [
  ...DIRECCION,
  NUCLEO,
  ...TLB_1,
  ...TLB_2,
  ...PARA_RECORRER,
  ...MEMORIA,
  ...HILOS,
];

/** El dato lleva la luz: entera en la pieza de la que se habla y un rastro en las que ya ha pasado. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado) {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [-3, 1, -3] as const, distancia: 72, grados: -20, altura: 40 },
    solidos: [...QUIETOS, ...ficha(estado)].map(conLuz),
  };
}
