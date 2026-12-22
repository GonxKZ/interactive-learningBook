/**
 * La bajada por las cuatro tablas, en sólidos.
 *
 * Cada tabla ocupa un marco de la RAM, y por eso debajo lleva silicio. Lo que hay escrito encima es papel, con sus
 * 512 líneas contadas, en 16 filas de 32. La línea que toca se levanta y enseña sus 64 bits. Lo único que brilla son
 * los unos. Las tablas van bajando de izquierda a derecha en el orden de la bajada, y no en el de sus direcciones.
 */
import { suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { bloquesDe, centroDe } from '../lam-entrada-de-tabla-de-paginas/bits.ts';
import type { Grupo } from '../lam-entrada-de-tabla-de-paginas/bits.ts';
import lamina, { PISOS } from './lamina.ts';

export const RECORRIDOS = ['la-bajada', 'los-permisos'] as const;

export interface Estado {
  readonly recorrido: (typeof RECORRIDOS)[number];
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'la-bajada', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(RECORRIDOS, recorrido),
  paso,
})) satisfies EstadoDelPaso<Estado>;

const DE_PIE: V3 = [90, 0, 0];
/** Lo que se lee va inclinado hacia quien mira. */
const INCLINADO: V3 = [50, 0, 0];
const ACCEDIDA = 1n << 5n;
const MODIFICADA = 1n << 6n;

/** Dónde va cada tabla y dónde se escriben su línea y su dirección, para que ningún hilo pase por encima de una letra. */
const SITIOS = {
  pml4: { x: -24, y: 24, rotulo: { linea: -4.5, siguiente: 2.1 } },
  pdpt: { x: -8, y: 16, rotulo: { linea: -9.4, siguiente: 0 } },
  pd: { x: 8, y: 8, rotulo: { linea: -4.5, siguiente: 2.1 } },
  pt: { x: 24, y: 0, rotulo: { linea: -8.3, siguiente: 2 } },
} as const;
const TABLAS = PISOS.map(({ id, siglas, indice, entrada, donde, siguiente }) => ({
  id,
  texto: siglas,
  linea: indice,
  valor: BigInt(entrada),
  donde,
  siguiente,
  ...SITIOS[id],
}));
type Tabla = (typeof TABLAS)[number];
/** La que lleva a la página. */
const ULTIMA = PISOS[3];
/** La dirección que se traduce, y el byte de la página al que va. */
const VIRTUAL = '0x555555558010';
const BYTE = 16;

/** 16 filas de 32 líneas: las 512. */
const COLUMNAS = 32;
const FILAS = 16;
const CELDA = 0.42;
const TINTA = 0.6;

const sitioDeLinea = ({ x, y, linea }: Tabla): V3 => [
  x + ((linea % COLUMNAS) - (COLUMNAS - 1) / 2) * CELDA,
  y + TINTA,
  (Math.floor(linea / COLUMNAS) - (FILAS - 1) / 2) * CELDA,
];

const gruposDe = ({ id }: Tabla): readonly Grupo[] => {
  const bit = (nombre: string, alto: number, bajo = alto): Grupo => ({
    pieza: `${id}/linea/${nombre}`,
    alto,
    bajo,
  });
  return [
    bit('no-ejecutar', 63),
    bit('altos', 62, 52),
    bit('direccion', 51, 12),
    ...(id === 'pt' ? [bit('libres', 11, 9), bit('global', 8)] : [bit('libres', 11, 8)]),
    bit('tamano', 7),
    bit('bit-6', 6),
    bit('accedida', 5),
    bit('cache', 4, 3),
    bit('usuario', 2),
    bit('escritura', 1),
    bit('presente', 0),
  ];
};

const PASO_DE_BIT = 0.4;
/**
 * La tira con los 64 bits va por encima de su tabla, hacia el fondo. Es más ancha que la tabla, para que cada bit se
 * pueda tocar cuando la cámara se acerca, y lo que sobra asoma hacia la derecha, donde la escalera ya ha bajado un piso.
 */
const TIRA = { x: 7, sube: 3.4, z: -6.8, ancho: 64 * PASO_DE_BIT + 0.8 } as const;

/** El procesador deja su marca en cada línea por la que pasa, y al escribir, otra en la última. */
type Marca = 'ninguna' | 'accedida' | 'modificada';
const EDICION = { ninguna: 0, accedida: 1, modificada: 2 } as const;
const BITS_DE = { ninguna: 0n, accedida: ACCEDIDA, modificada: ACCEDIDA | MODIFICADA } as const;

/** Lo que no cambia de una tabla: el silicio, sus líneas, y la que toca. */
const fijo = (tabla: Tabla, i: number): readonly Solido[] => {
  const { id, texto, linea, x, y, siguiente, rotulo } = tabla;
  const [lx, ly, lz] = sitioDeLinea(tabla);
  const ancho = COLUMNAS * CELDA;
  return [
    {
      id,
      pieza: id,
      forma: 'caja',
      en: [x, y, 0.6],
      mide: [ancho + 1, 0.5, FILAS * CELDA + 2.2],
      material: 'silicio',
      tono: -0.1,
      aparte: [0, -2.5, 0],
      turno: 0.6 + i * 0.05,
    },
    {
      id: `${id}/nombre`,
      pieza: id,
      forma: 'caja',
      en: [x - ancho / 2 + 2.4, y - 0.4, (FILAS * CELDA) / 2 + 2.6],
      mide: [5.4, 0.2, 2],
      giro: INCLINADO,
      material: 'carton',
      aparte: [0, -2.5, 0],
      turno: 0.6 + i * 0.05,
      impresos: [{ texto, en: [0, 0], cuerpo: 1.4 }],
    },
    {
      id: `${id}/otras`,
      pieza: `${id}/otras`,
      forma: 'caja',
      en: [x - ((COLUMNAS - 1) / 2) * CELDA, y + 0.5, -((FILAS - 1) / 2) * CELDA],
      mide: [CELDA * 0.8, 0.1, CELDA * 0.8],
      material: 'papel',
      tono: -0.35,
      copias: {
        cuantas: [COLUMNAS, 1, FILAS],
        paso: [CELDA, 0, CELDA],
        menos: [linea % COLUMNAS, 0, Math.floor(linea / COLUMNAS)],
      },
    },
    {
      id: `${id}/linea`,
      pieza: `${id}/linea`,
      forma: 'caja',
      en: [lx, ly, lz],
      mide: [CELDA * 1.3, 0.35, CELDA * 1.3],
      material: 'papel',
      tono: 0.8,
    },
    {
      id: `${id}/linea/tira`,
      pieza: `${id}/linea`,
      forma: 'caja',
      en: [x + TIRA.x, y + TIRA.sube, TIRA.z],
      mide: [TIRA.ancho, 0.12, 2],
      material: 'papel',
      tono: 0.3,
    },
    {
      id: `${id}/linea/rotulo`,
      pieza: `${id}/linea`,
      forma: 'caja',
      en: [x + TIRA.x, y + TIRA.sube - 0.75, TIRA.z + 1.7],
      mide: [TIRA.ancho, 0.12, 2],
      giro: INCLINADO,
      material: 'papel',
      tono: 0.6,
      impresos: [
        { texto: `línea ${linea}`, en: [rotulo.linea, 0], cuerpo: 1.4 },
        // La dirección va debajo de sus bits.
        { texto: siguiente, en: [rotulo.siguiente, 0], cuerpo: 1.4, letra: 'codigo' },
      ],
    },
    {
      id: `${id}/linea/hilo`,
      pieza: `${id}/linea`,
      forma: 'hilo',
      en: [lx, ly + 0.35, lz],
      hasta: [x + TIRA.x + rotulo.linea, y + TIRA.sube - 1.4, TIRA.z + 2.3],
      radio: 0.05,
      arco: 0.6,
      material: 'papel',
    },
  ];
};

/** Los trozos de la dirección, cada uno encima de la tabla en la que elige. */
const TROZOS = [
  { id: 'altos', texto: '0000', x: -38, ancho: 7 },
  ...TABLAS.map(({ id, linea, x }) => ({ id, texto: String(linea), x, ancho: 9 })),
  { id: 'byte', texto: String(BYTE), x: 37, ancho: 7 },
];
const ARRIBA = { y: 36, z: -6 } as const;
const MARCO: V3 = [37, -7, 0];

const DIRECCION: readonly Solido[] = [
  {
    id: 'direccion',
    pieza: 'direccion',
    forma: 'caja',
    en: [-0.5, ARRIBA.y, ARRIBA.z],
    mide: [84, 0.2, 5.4],
    giro: DE_PIE,
    material: 'carton',
    aparte: [0, 2, -2],
    turno: 0,
  },
  {
    id: 'direccion/entera',
    pieza: 'direccion',
    forma: 'caja',
    en: [0, ARRIBA.y - 1.9, ARRIBA.z + 0.25],
    mide: [13.6, 0.25, 1.9],
    giro: DE_PIE,
    material: 'papel',
    tono: 0.4,
    aparte: [0, 2, -2],
    turno: 0,
    impresos: [{ texto: VIRTUAL, en: [0, 0], cuerpo: 1.3, letra: 'codigo' }],
  },
  ...TROZOS.map(({ id, texto, x, ancho }, i): Solido => ({
    id: `direccion/${id}`,
    pieza: `direccion/${id}`,
    forma: 'caja',
    en: [x, ARRIBA.y + 0.5, ARRIBA.z + 0.25],
    mide: [ancho, 0.25, 2.4],
    giro: DE_PIE,
    material: 'papel',
    tono: id === 'altos' ? -0.6 : 0.4,
    aparte: [0, -1.5, 1.5],
    turno: 0.08 + i * 0.05,
    impresos: [{ texto, en: [0, 0], cuerpo: 1.5, letra: 'codigo' }],
  })),
  ...TABLAS.map((tabla): Solido => ({
    id: `direccion/${tabla.id}/hilo`,
    pieza: `direccion/${tabla.id}`,
    forma: 'hilo',
    en: [tabla.x, ARRIBA.y - 0.8, ARRIBA.z + 0.4],
    hasta: [sitioDeLinea(tabla)[0], sitioDeLinea(tabla)[1] + 0.35, sitioDeLinea(tabla)[2]],
    radio: 0.06,
    arco: 0,
    material: 'papel',
    tono: -0.3,
  })),
];

/** De cada línea sale un hilo hasta el principio de la tabla siguiente; de la última, hasta el marco. */
const SALTOS: readonly Solido[] = TABLAS.map((tabla, i): Solido => {
  const siguiente = TABLAS[i + 1];
  const hasta: V3 =
    siguiente === undefined
      ? [MARCO[0] - 3.5, MARCO[1] + 1.2, MARCO[2]]
      : [siguiente.x - (COLUMNAS * CELDA) / 2, siguiente.y + 0.6, -1];
  return {
    id: `${tabla.id}/salto`,
    pieza: `${tabla.id}/linea/direccion`,
    forma: 'hilo',
    // Sale del final de la dirección escrita, que es la que lleva a la tabla siguiente.
    en: [tabla.x + TIRA.x + tabla.rotulo.siguiente + 2.6, tabla.y + TIRA.sube - 1, TIRA.z + 2.1],
    hasta,
    radio: 0.1,
    arco: 1.5,
    material: 'cobre',
  };
});

const EXTREMOS: readonly Solido[] = [
  {
    id: 'mmu',
    pieza: 'mmu',
    forma: 'caja',
    en: [-38, 25, 0],
    mide: [8, 1, 8],
    material: 'silicio',
    impresos: [{ texto: 'MMU', en: [0, 2.6], cuerpo: 1.3, tinta: 'claro' }],
  },
  {
    id: 'cr3',
    pieza: 'cr3',
    forma: 'caja',
    en: [-38, 26, -1],
    mide: [6.4, 0.5, 2.4],
    material: 'cobre',
    // El número lo dice la ficha del segundo paso. Aquí no cabe a un tamaño que se lea.
    impresos: [{ texto: 'CR3', en: [0, 0], cuerpo: 1.7, letra: 'codigo' }],
  },
  {
    id: 'cr3/hilo',
    pieza: 'cr3',
    forma: 'hilo',
    en: [-34.8, 26.3, -1],
    hasta: [-24 - (COLUMNAS * CELDA) / 2, 24.6, -(FILAS * CELDA) / 2],
    radio: 0.1,
    arco: 2,
    material: 'cobre',
  },
  {
    id: 'sistema',
    pieza: 'sistema',
    forma: 'caja',
    en: [-34, 8, 0],
    mide: [12.6, 0.4, 3],
    giro: INCLINADO,
    material: 'carton',
    impresos: [{ texto: 'sistema operativo', en: [0, 0], cuerpo: 1.3 }],
  },
  {
    id: 'marco',
    pieza: 'marco',
    forma: 'caja',
    en: MARCO,
    mide: [7, 1, 7],
    material: 'silicio',
    tono: 0.2,
  },
  {
    id: 'marco/nombre',
    pieza: 'marco',
    forma: 'caja',
    en: [MARCO[0], MARCO[1] - 0.6, 5.2],
    mide: [7, 0.2, 2],
    giro: INCLINADO,
    material: 'carton',
    impresos: [{ texto: ULTIMA.siguiente, en: [0, 0], cuerpo: 1.4, letra: 'codigo' }],
  },
  {
    id: 'marco/x',
    pieza: 'marco/x',
    forma: 'caja',
    en: [MARCO[0], MARCO[1] + 1, MARCO[2] - 1],
    mide: [1.4, 0.8, 1.4],
    material: 'dato',
    luz: 1,
    impresos: [{ texto: 'x', en: [0, 0], cuerpo: 1, letra: 'codigo' }],
  },
  {
    id: 'direccion/byte/hilo',
    pieza: 'direccion/byte',
    forma: 'hilo',
    en: [37, ARRIBA.y - 0.8, ARRIBA.z + 0.4],
    hasta: [MARCO[0], MARCO[1] + 1.8, MARCO[2] - 1],
    radio: 0.06,
    arco: 0,
    material: 'papel',
    tono: -0.3,
  },
];

const FIJO: readonly Solido[] = [...DIRECCION, ...EXTREMOS, ...TABLAS.flatMap(fijo), ...SALTOS];

interface Ficha {
  readonly texto: string;
  readonly en: V3;
}

/** Lo que sabe la MMU en cada paso de la bajada. */
const BAJADA: readonly Ficha[] = [
  { texto: VIRTUAL, en: [0, ARRIBA.y - 1.9, ARRIBA.z + 0.5] },
  { texto: PISOS[0].tabla, en: [-38, 24, 6.5] },
  ...TABLAS.map(({ donde, x, y }): Ficha => ({ texto: donde, en: [x + 3, y - 0.6, 7] })),
  { texto: `0x${(Number(ULTIMA.siguiente) + BYTE).toString(16)}`, en: [37, -9.4, 7.2] },
];

/** En el otro recorrido se posa encima del bit que se está mirando. `aparta` la corre a la derecha si la cruza un hilo. */
const encimaDelBit = (texto: string, { x, y }: Tabla, bit: number, aparta = 0): Ficha => ({
  texto,
  en: [
    centroDe({ pieza: '', alto: bit, bajo: bit }, x + TIRA.x, PASO_DE_BIT) + aparta,
    y + TIRA.sube + 2.6,
    TIRA.z - 0.6,
  ],
});
const PERMISOS: readonly Ficha[] = [
  ...TABLAS.map((tabla) => encimaDelBit('W = 1', tabla, 1, 3)),
  ...TABLAS.slice(-1).map((tabla) => encimaDelBit('D = 1', tabla, 6)),
];

const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];

function fichaDe({ recorrido, paso }: Estado): Ficha & { readonly pieza: string } {
  const lugar = paso ?? 0;
  const [primera] = BAJADA;
  const ficha = (recorrido === 'la-bajada' ? BAJADA : PERMISOS)[lugar] ?? primera;
  return {
    texto: ficha?.texto ?? '',
    en: ficha?.en ?? [0, 0, 0],
    pieza: paso === null ? 'direccion' : (pasosDe(recorrido)[lugar]?.pieza ?? 'direccion'),
  };
}

function marcaDe({ recorrido, paso }: Estado, tabla: number): Marca {
  if (paso === null) return 'ninguna';
  if (recorrido === 'la-bajada') return paso >= tabla + 2 ? 'accedida' : 'ninguna';
  if (paso === TABLAS.length && tabla === TABLAS.length - 1) return 'modificada';
  return paso >= tabla ? 'accedida' : 'ninguna';
}

/** La bajada se ve entera. Para los permisos hay que acercarse a los bits. */
function poseDe(estado: Estado): Pose {
  if (estado.recorrido === 'la-bajada' || estado.paso === null)
    return { mira: [0, 20, 0], distancia: 118, grados: -7, altura: 36 };
  const [x, y] = fichaDe(estado).en;
  return { mira: [x - 7, y - 4, 0], distancia: 58, grados: -7, altura: 36 };
}

export function montaje(estado: Estado): Montaje {
  const { texto, en, pieza } = fichaDe(estado);
  return {
    metros: 0.01,
    pose: poseDe(estado),
    solidos: [
      // Mientras la ficha está posada en su sitio de la dirección, la tarjeta de debajo sobra.
      ...FIJO.filter(({ id }) => id !== 'direccion/entera' || texto !== VIRTUAL),
      ...TABLAS.flatMap((tabla, i) =>
        gruposDe(tabla).map((grupo, j): Solido => {
          const marca = marcaDe(estado, i);
          return {
            ...bloquesDe(
              {
                id: tabla.id,
                valor: tabla.valor | BITS_DE[marca],
                edicion: EDICION[marca],
                en: [tabla.x + TIRA.x, tabla.y + TIRA.sube + 0.12, TIRA.z],
                paso: PASO_DE_BIT,
                lado: 1.6,
              },
              grupo,
            ),
            aparte: [0, 1 + (j % 3) * 0.7, 0],
            turno: 0.4 + i * 0.05,
          };
        }),
      ),
      {
        id: 'ficha',
        pieza,
        forma: 'caja',
        en,
        mide: [texto.length * 0.9 + 1.4, 0.2, 2.2],
        giro: pieza === 'direccion' ? DE_PIE : INCLINADO,
        material: 'papel',
        tono: 0.8,
        // Al abrirse la dirección, se va con ella.
        aparte: pieza === 'direccion' ? [0, 2, -2] : [0, -2.5, 0],
        turno: 0,
        impresos: [{ texto, en: [0, 0], cuerpo: 1.4, tinta: 'acento', letra: 'codigo' }],
      },
    ],
  };
}

/** En una página estrecha se mira de cerca la tabla del paso, y en reposo, la primera con lo que la elige. */
export function poseEstrecha(estado: Estado): Pose {
  if (estado.paso === null) return { mira: [-26, 27, 0], distancia: 52, grados: -7, altura: 32 };
  const [x, y, z] = fichaDe(estado).en;
  const [lado, sube] = estado.recorrido === 'la-bajada' ? [-1, 2] : [-2.5, -1.5];
  return { mira: [x + lado, y + sube, z / 2], distancia: 34, grados: -7, altura: 38 };
}
