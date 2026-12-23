/**
 * El objeto, la lista y quien quiere pasar, levantados en papel.
 *
 * Nada de esto tiene cuerpo, así que se hace de papel y cartón. El objeto es una tira de cuatro casillas. Su
 * tipo efectivo cuelga de un hilo. La lista de la norma es una hoja de cartón que se pone de pie delante, con una
 * ventana por cada clase de tipo que admite, y cada expresión es una tarjeta atada a la dirección del objeto. El
 * hilo de las que caben cruza su ventana. El de las que no se acaba en el cartón.
 *
 * El objeto va sobre un zócalo y asoma por encima de la hoja. Lo que tiene un hilo atado no se mueve al separar
 * las piezas, y así ningún hilo se queda en el aire.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel. En una
 * hoja puesta de pie, lo que en su plano está en z = −3 queda a tres unidades del suelo.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';

export type Norma = 'c' | 'cpp';

export const LECTORES = [
  'lee-int',
  'lee-const',
  'lee-unsigned',
  'lee-caja',
  'lee-bytes',
  'lee-float',
  'lee-short',
] as const;
export type Lector = (typeof LECTORES)[number];

export interface Estado {
  /** Qué hoja está de pie. La otra queda tumbada delante, boca arriba. */
  readonly norma: Norma;
  /** Con las dos hojas tumbadas se ve el objeto solo. Las tarjetas esperan sin hilo, que no hay ventana a la que ir. */
  readonly sinLista?: boolean;
  /** La tarjeta que se ha soltado, si hay alguna. */
  readonly lector: Lector | null;
  /** De 0 a 1: cuánto ha avanzado por su hilo. */
  readonly llegada: number;
}

type Punto = readonly [x: number, y: number, z: number];

interface Ventana {
  readonly id: string;
  readonly rotulo: readonly string[];
  readonly x: number;
}

const ALTO_DE_LISTA = 5.6;
const ANCHO_DE_LISTA = 22;
const ALTURA_DE_VENTANA = 2.4;
const ANCHO_DE_VENTANA = 3.2;
const FONDO_DEL_OBJETO = -7;
const ALTO_DEL_ZOCALO = 2.8;
const FILA_DE_TARJETAS = 8;
/** Dónde empieza por delante la hoja tumbada. */
const PIE_DE_LA_TUMBADA = ALTO_DE_LISTA + 0.3;
/** Las tarjetas se inclinan hacia atrás para que les dé la luz. */
const INCLINADA = 68;

/** Las ventanas de cada hoja, de izquierda a derecha y en el orden en que las da la norma. */
export const VENTANAS: Readonly<Record<Norma, readonly Ventana[]>> = {
  c: [
    { id: 'hueco-compatible', rotulo: ['compatible'], x: -8.4 },
    { id: 'hueco-calificado', rotulo: ['const, volatile'], x: -4.2 },
    { id: 'hueco-signo', rotulo: ['otro signo'], x: 0 },
    { id: 'hueco-agregado', rotulo: ['lo contiene'], x: 4.2 },
    { id: 'hueco-caracter', rotulo: ['carácter'], x: 8.4 },
  ],
  cpp: [
    { id: 'hueco-similar', rotulo: ['similar'], x: -7 },
    { id: 'hueco-signo-cpp', rotulo: ['otro signo'], x: 0 },
    { id: 'hueco-bytes-cpp', rotulo: ['char', 'unsigned char', 'std::byte'], x: 7 },
  ],
};

/** Por qué ventana pasa cada expresión sobre un `int`; `null` si se queda delante del cartón. */
export const PASO: Readonly<Record<Lector, Readonly<Record<Norma, string | null>>>> = {
  'lee-int': { c: 'hueco-compatible', cpp: 'hueco-similar' },
  'lee-const': { c: 'hueco-calificado', cpp: 'hueco-similar' },
  'lee-unsigned': { c: 'hueco-signo', cpp: 'hueco-signo-cpp' },
  'lee-caja': { c: 'hueco-agregado', cpp: null },
  'lee-bytes': { c: 'hueco-caracter', cpp: 'hueco-bytes-cpp' },
  'lee-float': { c: null, cpp: null },
  'lee-short': { c: null, cpp: null },
};

const TEXTO: Readonly<Record<Lector, string>> = {
  'lee-int': 'int',
  'lee-const': 'const int',
  'lee-unsigned': 'unsigned',
  'lee-caja': 'struct caja',
  'lee-bytes': 'unsigned char',
  'lee-float': 'float',
  'lee-short': 'short',
};

const rectangulo = (
  x: number,
  z: number,
  ancho: number,
  alto: number,
): readonly (readonly [number, number])[] => [
  [x - ancho / 2, z - alto / 2],
  [x + ancho / 2, z - alto / 2],
  [x + ancho / 2, z + alto / 2],
  [x - ancho / 2, z + alto / 2],
];

/** Bytes de `int n = 7;` en x86-64. La luz de cada casilla son sus bits a uno, de ocho. */
const BYTES = [7, 0, 0, 0] as const;
const unos = (byte: number): number => byte.toString(2).replaceAll('0', '').length;

const OBJETO = [
  {
    id: 'bandeja',
    pieza: 'objeto',
    forma: 'caja',
    en: [0, 0, FONDO_DEL_OBJETO],
    mide: [11, ALTO_DEL_ZOCALO, 3.4],
    material: 'carton',
    turno: 0,
  },
  ...BYTES.map((byte, indice) => ({
    id: `byte-${String(indice)}`,
    pieza: 'byte',
    forma: 'caja' as const,
    en: [-3.9 + indice * 2.6, ALTO_DEL_ZOCALO, FONDO_DEL_OBJETO] as const,
    mide: [2.3, 0.7, 2.3] as const,
    material: 'papel' as const,
    luz: unos(byte) / 8,
    impresos: [{ texto: byte.toString(16).padStart(2, '0'), en: [0, 0] as const, cuerpo: 1.1 }],
    aparte: [(indice - 1.5) * 0.45, 1.6, 0] as const,
    turno: 0.15,
  })),
] as const;

const ETIQUETA = [
  {
    id: 'etiqueta',
    pieza: 'tipo-efectivo',
    forma: 'hoja',
    en: [8.8, ALTO_DEL_ZOCALO, FONDO_DEL_OBJETO],
    giro: [INCLINADA, 0, 0],
    hoja: {
      contorno: [
        [-2.6, 0],
        [-2.6, -2],
        [-1.8, -2.8],
        [1.8, -2.8],
        [2.6, -2],
        [2.6, 0],
      ],
      huecos: [rectangulo(0, -2.3, 0.35, 0.35)],
      impresos: [{ texto: 'int', en: [0, -0.95], cuerpo: 1.2, tinta: 'tinta' }],
    },
    material: 'papel',
    turno: 0.3,
  },
  {
    id: 'hilo-de-la-etiqueta',
    pieza: 'tipo-efectivo',
    forma: 'hilo',
    // El agujero de la etiqueta, a 2,3 de su pie.
    en: [8.8, ALTO_DEL_ZOCALO + 2.13, FONDO_DEL_OBJETO - 0.86],
    hasta: [5.4, ALTO_DEL_ZOCALO, FONDO_DEL_OBJETO],
    radio: 0.05,
    arco: 0.8,
    material: 'papel',
    turno: 0.3,
  },
] as const;

/** Dónde está la bisagra de una solapa, en el borde de arriba de su ventana. */
const bisagra = (x: number, dePie: boolean, suelo: number): Punto =>
  dePie ? [x, ALTURA_DE_VENTANA + 1.3, 0.1] : [x, suelo + 0.15, PIE_DE_LA_TUMBADA - ALTURA_DE_VENTANA - 1.3];

/** Lo que levanta de la mesa la hoja que cae encima de la otra. */
const ENCIMA = 0.3;

/** Una hoja de cartón con sus ventanas, de pie o tumbada, y la solapa que se abre en cada una. */
function lista(norma: Norma, dePie: boolean, abierta: string | null, suelo = 0) {
  const pieza = norma === 'c' ? 'lista-c' : 'lista-cpp';
  const ventanas = VENTANAS[norma];
  return [
    {
      id: pieza,
      pieza,
      forma: 'hoja' as const,
      en: [0, suelo, dePie ? 0 : PIE_DE_LA_TUMBADA] as const,
      giro: [dePie ? 90 : 0, 0, 0] as const,
      hoja: {
        contorno: rectangulo(0, -ALTO_DE_LISTA / 2, ANCHO_DE_LISTA, ALTO_DE_LISTA),
        huecos: ventanas.map(({ x }) => rectangulo(x, -ALTURA_DE_VENTANA, ANCHO_DE_VENTANA, 2.6)),
        impresos: [
          {
            texto: norma === 'c' ? 'C23, §6.5.1' : 'C++23, §7.2.1',
            en: [0, -ALTO_DE_LISTA + 0.95] as const,
            cuerpo: 0.8,
          },
        ],
      },
      grosor: 0.12,
      material: 'carton' as const,
      tono: dePie ? 0.35 : 0,
      turno: norma === 'c' ? 0.45 : 1,
    },
    ...ventanas.map(({ id, rotulo, x }) => ({
      id: `solapa-${id}`,
      pieza: id,
      forma: 'hoja' as const,
      en: bisagra(x, dePie, suelo),
      giro: [dePie ? (abierta === id ? 5 : 60) : 0, 0, 0] as const,
      hoja: {
        contorno: rectangulo(0, 1.3, ANCHO_DE_VENTANA, 2.6),
        impresos: rotulo.map((texto, linea) => ({
          texto,
          en: [0, 1.3 + (linea - (rotulo.length - 1) / 2) * 0.7] as const,
          cuerpo: rotulo.length > 1 || texto.length > 12 ? 0.4 : 0.55,
        })),
      },
      material: 'papel' as const,
      ...(dePie ? { aparte: [0, 0.8, 2.6] as const } : {}),
      turno: norma === 'c' ? 0.6 : 1,
    })),
  ];
}

const entre = (a: Punto, b: Punto, cuanto: number): Punto => [
  a[0] + (b[0] - a[0]) * cuanto,
  a[1] + (b[1] - a[1]) * cuanto,
  a[2] + (b[2] - a[2]) * cuanto,
];

/** El trozo de cartón sin ventana que le queda más cerca, contando los de los bordes de la hoja. */
function cartonJunto(x: number, norma: Norma): number {
  const centros = VENTANAS[norma].map((ventana) => ventana.x);
  const borde = (ANCHO_DE_LISTA / 2 + Math.max(...centros) + ANCHO_DE_VENTANA / 2) / 2;
  const entre = centros.slice(1).map((centro, cual) => (centro + (centros[cual] ?? centro)) / 2);
  return [-borde, ...entre, borde].reduce((mejor, otro) =>
    Math.abs(otro - x) <= Math.abs(mejor - x) ? otro : mejor,
  );
}

/** Los sitios por los que pasa una tarjeta: el suyo, la ventana o el cartón, y el objeto si llega. */
export function caminoDe(lector: Lector, norma: Norma): readonly [Punto, Punto, ...Punto[]] {
  const x = (LECTORES.indexOf(lector) - (LECTORES.length - 1) / 2) * 3.4;
  const salida: Punto = [x, 1.5, FILA_DE_TARJETAS];
  const ventana = VENTANAS[norma].find(({ id }) => id === PASO[lector][norma]);
  // Delante de las solapas, para que se vea que no ha pasado.
  if (ventana === undefined) return [salida, [cartonJunto(x, norma), 1.5, 2]];
  return [salida, [ventana.x, ALTURA_DE_VENTANA, 0], [0, ALTO_DEL_ZOCALO + 2.2, FONDO_DEL_OBJETO]];
}

/**
 * El hilo va por debajo de la solapa y acaba en el borde del zócalo, sin cruzar ningún letrero. La tarjeta pasa
 * por el centro de la ventana y se para encima de los bytes. Si no pasa, el hilo llega al pie del cartón por debajo de
 * ella.
 */
function hiloDe(lector: Lector, norma: Norma): readonly Punto[] {
  const [salida, primero, final] = caminoDe(lector, norma);
  if (final === undefined) return [salida, [primero[0], 0.25, 0.1]];
  return [salida, [primero[0], primero[1] - 1, 0], [0, ALTO_DEL_ZOCALO + 0.1, FONDO_DEL_OBJETO + 1.6]];
}

/** Dónde está la tarjeta cuando ha recorrido esa parte de su camino, con el mismo tiempo para cada tramo. */
export function sitioDe(lector: Lector, norma: Norma, llegada: number): Punto {
  const camino = caminoDe(lector, norma);
  const tramos = camino.length - 1;
  const avance = Math.min(Math.max(llegada, 0), 1) * tramos;
  const tramo = Math.min(Math.floor(avance), tramos - 1);
  const [desde, hasta] = [camino[tramo], camino[tramo + 1]];
  return desde === undefined || hasta === undefined ? camino[0] : entre(desde, hasta, avance - tramo);
}

function tarjetas({ norma, lector, llegada, sinLista }: Estado) {
  return LECTORES.flatMap((id) => {
    const suelta = id === lector;
    const sitio = sitioDe(id, norma, suelta ? llegada : 0);
    const puntos = sinLista === true ? [] : hiloDe(id, norma);
    return [
      {
        id,
        pieza: id,
        forma: 'hoja' as const,
        en: sitio,
        giro: [INCLINADA, 0, 0] as const,
        hoja: {
          contorno: rectangulo(0, 0, 3, 1.8),
          impresos: [{ texto: TEXTO[id], en: [0, 0] as const, cuerpo: TEXTO[id].length > 9 ? 0.4 : 0.6 }],
        },
        material: 'papel' as const,
        tono: PASO[id][norma] === null ? -0.5 : 0.2,
        turno: 0.8,
      },
      ...puntos.slice(1).map((hasta, tramo) => ({
        id: `hilo-${id}-${String(tramo)}`,
        pieza: id,
        forma: 'hilo' as const,
        en: puntos[tramo] ?? hasta,
        hasta,
        radio: suelta ? 0.07 : 0.04,
        arco: tramo > 0 ? 0.3 : PASO[id][norma] === null ? 0 : -0.2,
        material: 'papel' as const,
        turno: 0.8,
      })),
    ];
  });
}

export const REPOSO: Estado = { norma: 'c', lector: null, llegada: 0 };

/**
 * A la mitad de su camino, una tarjeta que pasa está en su ventana. Se para un poco antes, porque ahí la solapa abierta
 * la taparía y no se leería cuál de las dos es. La que no pasa se queda, al final, en el cartón.
 */
const ANTE_SU_VENTANA = 0.36;
const PASOS = {
  desmontar: [
    { ...REPOSO, sinLista: true },
    { ...REPOSO, sinLista: true },
    { ...REPOSO, sinLista: true },
    REPOSO,
    { norma: 'c', lector: 'lee-int', llegada: ANTE_SU_VENTANA },
    { norma: 'c', lector: 'lee-bytes', llegada: ANTE_SU_VENTANA },
    { ...REPOSO, norma: 'cpp' },
  ],
  'como-unsigned': [
    { norma: 'c', lector: 'lee-unsigned', llegada: 0 },
    { norma: 'c', lector: 'lee-unsigned', llegada: 0 },
    { norma: 'c', lector: 'lee-unsigned', llegada: ANTE_SU_VENTANA },
    { norma: 'c', lector: 'lee-unsigned', llegada: 1 },
  ],
  'como-float': [
    { norma: 'c', lector: 'lee-float', llegada: 0 },
    { norma: 'c', lector: 'lee-float', llegada: 0 },
    { norma: 'c', lector: 'lee-float', llegada: 1 },
  ],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

export function montaje(estado: Estado) {
  const abierta = estado.lector === null ? null : PASO[estado.lector][estado.norma];
  const sinLista = estado.sinLista === true;
  return {
    metros: 0.01,
    pose: { mira: [0, 1.6, 0.8] as const, distancia: 50, grados: -20, altura: 36 },
    solidos: [
      ...OBJETO,
      ...ETIQUETA,
      ...lista('c', estado.norma === 'c' && !sinLista, abierta, sinLista ? ENCIMA : 0),
      ...lista('cpp', estado.norma === 'cpp', abierta),
      ...tarjetas(estado),
    ],
  };
}
