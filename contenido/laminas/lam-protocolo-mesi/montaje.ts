/**
 * Dos núcleos con la misma línea en su L1, la red que los une y la L3 detrás.
 *
 * Los circuitos son de silicio y lo que está guardado en ellos, de papel. Las cantidades son las de Zen 4: 64 sitios
 * en la cola, 512 líneas en la L1 y ocho juegos de etiquetas en la L3. La línea de los contadores está fuera de su
 * sitio, ampliada, con sus 64 bytes a la vista. La forma de las piezas no la publica AMD y es de la lámina.
 *
 * En cada paso, la letra de cada copia y los mensajes de la red salen de la historia de abajo. La línea en camino es
 * siempre la misma: sale de quien la entrega y va a quien la ha pedido.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

type Nucleo = 0 | 1;
export type Letra = 'M' | 'E' | 'S' | 'I';
type Quien = Nucleo | 'l3';

/** Cómo queda todo después de un paso. Lo que un paso no nombra se queda como estaba. */
interface Suceso {
  readonly letras?: readonly [Letra, Letra];
  /** El mensaje que está en la red, con quien lo manda. `null` si ya ha llegado. */
  readonly pide?: { readonly que: 'GetS' | 'GetM'; readonly quien: Nucleo } | null;
  /** De quién a quién va la línea. `null` si no va ninguna. */
  readonly viaja?: { readonly de: Quien; readonly a: Nucleo } | null;
  /** Escrituras que esperan en cada cola. */
  readonly esperan?: readonly [number, number];
}

/** Uno por cada paso de los recorridos de la lámina. */
export const HISTORIAS = {
  'dos-contadores': [
    { letras: ['M', 'I'] },
    { esperan: [0, 30] },
    { pide: { que: 'GetM', quien: 1 } },
    { letras: ['I', 'I'], esperan: [10, 30] },
    { pide: null, viaja: { de: 0, a: 1 } },
    { letras: ['I', 'M'], viaja: null, esperan: [30, 0] },
    { pide: { que: 'GetM', quien: 0 } },
  ],
  'leer-y-escribir-a-solas': [
    { letras: ['I', 'I'] },
    { pide: { que: 'GetS', quien: 0 } },
    {},
    { pide: null, viaja: { de: 'l3', a: 0 } },
    { letras: ['E', 'I'], viaja: null },
    { letras: ['M', 'I'] },
  ],
  'leer-los-dos': [
    { letras: ['E', 'I'] },
    { pide: { que: 'GetS', quien: 1 } },
    { letras: ['S', 'S'], pide: null },
    { esperan: [1, 0] },
    { pide: { que: 'GetM', quien: 0 } },
    { letras: ['S', 'I'] },
    { letras: ['M', 'I'], pide: null, esperan: [0, 0] },
  ],
} as const satisfies Readonly<Record<string, readonly Suceso[]>>;
export type Recorrido = keyof typeof HISTORIAS;

export interface Estado {
  readonly recorrido: Recorrido;
  /** Paso del recorrido en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'dos-contadores', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(HISTORIAS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

export type Momento = Required<Suceso>;

/** En reposo, la línea va de camino del núcleo 0 al 1, que es cuando se ven todas las piezas. */
const SIN_EMPEZAR: Momento = {
  letras: ['I', 'I'],
  pide: { que: 'GetM', quien: 1 },
  viaja: { de: 0, a: 1 },
  esperan: [0, 30],
};
const VACIO: Momento = { letras: ['I', 'I'], pide: null, viaja: null, esperan: [0, 0] };

export function momento({ recorrido, paso }: Estado): Momento {
  if (paso === null) return SIN_EMPEZAR;
  const historia: readonly Suceso[] = HISTORIAS[recorrido];
  return historia.slice(0, paso + 1).reduce<Momento>((antes, suceso) => ({ ...antes, ...suceso }), VACIO);
}

const NUCLEOS = [0, 1] as const;
const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.6;
const centroDe = (nucleo: Nucleo): number => (nucleo === 0 ? -14 : 14);
/** De delante a atrás: las letras, los núcleos con su cola, su línea y su L1, la red y la L3. */
const FILA = { letras: 19, cola: 10.4, linea: 5.4, cache: -1, red: -8.6, l3: -17 } as const;

export const SITIOS_DE_LA_COLA = 64;
const RANURA = 0.3;
const primeraRanura = (nucleo: Nucleo): number => centroDe(nucleo) - ((SITIOS_DE_LA_COLA - 1) * RANURA) / 2;
export const CONJUNTOS = 64;
export const VIAS = 8;
const ENTRE_VIAS = 0.68;

/** La mitad de las vías. El motor solo da volumen a todas las copias de una retícula si no pasan de 256. */
const VIAS_POR_BANDA = VIAS / 2;
const BANDAS = [0, 1] as const;

/** La línea ampliada: etiqueta, estado y 64 bytes, a tercio de centímetro por byte. */
export const BYTES = 64;
const BYTE = 0.26;
const ANCHO_DE_LOS_BYTES = BYTES * BYTE;
const ANCHO_DE_ETIQUETA = 2.6;
const ANCHO_DE_ESTADO = 1.8;
const ANCHO_DE_LA_LINEA = ANCHO_DE_ETIQUETA + ANCHO_DE_ESTADO + ANCHO_DE_LOS_BYTES + 0.6;
const ALTURA_DE_LA_LINEA = SUELO + 0.3;

/** Los campos de la línea, de izquierda a derecha. En los dos núcleos van en el mismo orden. */
const CAMPOS = [
  { nombre: 'etiqueta', ancho: ANCHO_DE_ETIQUETA },
  { nombre: 'estado', ancho: ANCHO_DE_ESTADO },
  { nombre: 'a', ancho: 8 * BYTE },
  { nombre: 'b', ancho: 8 * BYTE },
  { nombre: 'resto', ancho: 48 * BYTE },
] as const;

function campos(nucleo: Nucleo, letra: Letra): readonly Solido[] {
  let borde = centroDe(nucleo) - ANCHO_DE_LA_LINEA / 2 + 0.3;
  return CAMPOS.map(({ nombre, ancho }, lugar): Solido => {
    const centro = borde + ancho / 2;
    borde += ancho;
    const esContador = nombre === 'a' || nombre === 'b';
    const caducado = letra === 'I' && nombre !== 'estado';
    return {
      id: `linea-${nucleo}-${nombre}`,
      pieza: `nucleo-${nucleo}/linea/${nombre}`,
      forma: 'caja',
      en: [centro, ALTURA_DE_LA_LINEA + 0.2, FILA.linea],
      mide: [ancho - 0.1, 0.25, 2],
      // Una copia inválida sigue ahí, sin su color de papel: los bytes no se borran.
      material: caducado ? 'carton' : 'papel',
      tono: caducado ? -0.35 : lugar % 2 === 0 ? 0.2 : -0.1,
      aparte: [(lugar - 2) * 0.4, 2 + 0.5 * lugar, 0],
      turno: 0.34 + 0.02 * lugar,
      ...(nombre === 'estado' && { impresos: impreso(letra, 1.3) }),
      ...(esContador && { impresos: impreso(nombre, 1.1) }),
      ...(nombre === 'etiqueta' && { impresos: impreso('de quién', 0.5) }),
    };
  });
}

function circuitos(nucleo: Nucleo): readonly Solido[] {
  const este = `nucleo-${nucleo}`;
  const x = centroDe(nucleo);
  return [
    {
      id: `${este}-dado`,
      pieza: este,
      forma: 'caja',
      en: [x, 0, 4],
      mide: [25, SUELO, 17.6],
      material: 'silicio',
      tono: -0.3,
      turno: 0,
    },
    {
      id: `${este}-peine`,
      pieza: `${este}/cola`,
      forma: 'caja',
      en: [x, SUELO, FILA.cola],
      mide: [SITIOS_DE_LA_COLA * RANURA + 0.8, 0.3, 2.4],
      material: 'silicio',
      tono: 0.3,
      aparte: [0, 1.6, 1],
      turno: 0.1,
    },
    {
      id: `${este}-ranuras`,
      pieza: `${este}/cola`,
      forma: 'caja',
      en: [primeraRanura(nucleo), SUELO + 0.3, FILA.cola],
      mide: [0.06, 0.8, 2],
      material: 'silicio',
      tono: 0.6,
      copias: { cuantas: [SITIOS_DE_LA_COLA, 1, 1], paso: [RANURA, 0, 0] },
      aparte: [0, 1.6, 1],
      turno: 0.1,
    },
    {
      id: `${este}-l1`,
      pieza: `${este}/cache`,
      forma: 'caja',
      en: [x, SUELO, FILA.cache],
      mide: [CONJUNTOS * RANURA + 0.8, 0.3, VIAS * ENTRE_VIAS + 0.6],
      material: 'silicio',
      tono: 0.15,
      aparte: [0, 1.4, -0.6],
      turno: 0.2,
    },
    ...BANDAS.map((banda): Solido => ({
      id: `${este}-lineas-${banda}`,
      pieza: `${este}/cache`,
      forma: 'caja',
      en: [
        x - ((CONJUNTOS - 1) * RANURA) / 2,
        SUELO + 0.3,
        FILA.cache + (banda * VIAS_POR_BANDA - (VIAS - 1) / 2) * ENTRE_VIAS,
      ],
      mide: [0.2, 0.35, 0.5],
      material: 'papel',
      copias: {
        cuantas: [CONJUNTOS, 1, VIAS_POR_BANDA],
        paso: [RANURA, 0, ENTRE_VIAS],
        // El hueco es el de la línea ampliada.
        ...(banda === 1 && { menos: [0, 0, VIAS_POR_BANDA - 1] as const }),
      },
      aparte: [0, 2.6, -0.6],
      turno: 0.25,
    })),
    {
      id: `${este}-linea`,
      pieza: `${este}/linea`,
      forma: 'caja',
      en: [x, SUELO + 0.1, FILA.linea],
      mide: [ANCHO_DE_LA_LINEA, 0.35, 2.4],
      material: 'carton',
      aparte: [0, 1.4, 0],
      turno: 0.3,
    },
  ];
}

/** Las escrituras que esperan en la cola, una por ranura desde la primera. */
function esperando(nucleo: Nucleo, cuantas: number): Solido {
  return {
    id: `nucleo-${nucleo}-esperan`,
    pieza: `nucleo-${nucleo}/cola`,
    forma: 'caja',
    en: [primeraRanura(nucleo) + RANURA / 2, SUELO + 0.3, FILA.cola],
    mide: [0.14, 0.7, 1.8],
    material: 'dato',
    copias: {
      cuantas: [SITIOS_DE_LA_COLA - 1, 1, 1],
      paso: [RANURA, 0, 0],
      luces: Uint8Array.from({ length: SITIOS_DE_LA_COLA - 1 }, (_, i) => (i < cuantas ? 255 : 0)),
      edicion: cuantas,
    },
    aparte: [0, 2.8, 1],
    turno: 0.1,
  };
}

const NUCLEOS_DEL_CHIP = 8;
const BARRA = { y: 0.2, alto: 0.4 } as const;
const COMUN: readonly Solido[] = [
  {
    id: 'cables',
    pieza: 'red',
    forma: 'caja',
    en: [0, BARRA.y, FILA.red - 0.9],
    mide: [54, BARRA.alto, 0.12],
    material: 'cobre',
    copias: { cuantas: [1, 1, 7], paso: [0, 0, 0.3] },
    aparte: [0, 0.8, 0],
    turno: 0.5,
  },
  {
    id: 'l3',
    pieza: 'l3',
    forma: 'caja',
    en: [0, 0, FILA.l3],
    mide: [48, 0.6, 9],
    material: 'silicio',
    tono: -0.2,
    turno: 0.7,
  },
  {
    id: 'l3-linea',
    pieza: 'l3/linea',
    forma: 'caja',
    en: [-13, 0.6, FILA.l3 + 2.4],
    mide: [ANCHO_DE_LOS_BYTES, 0.25, 2],
    material: 'papel',
    aparte: [0, 2, 0],
    turno: 0.75,
    impresos: impreso('la línea, en la L3', 0.9),
  },
  {
    // Un bloque por núcleo del procesador medido, con las 16 384 etiquetas de su L2 en 128 filas de 128.
    id: 'l3-etiquetas',
    pieza: 'l3/etiquetas-repetidas',
    forma: 'caja',
    en: [2.6, 0.6, FILA.l3],
    mide: [2.2, 0.5, 6.4],
    material: 'papel',
    tono: -0.3,
    copias: { cuantas: [NUCLEOS_DEL_CHIP, 1, 1], paso: [2.7, 0, 0] },
    aparte: [0, 2.4, 0],
    turno: 0.8,
  },
];

const LETRAS = [
  { letra: 'M', pieza: 'estados/m', nombre: 'modificada' },
  { letra: 'E', pieza: 'estados/e', nombre: 'exclusiva' },
  { letra: 'S', pieza: 'estados/s', nombre: 'compartida' },
  { letra: 'I', pieza: 'estados/i', nombre: 'inválida' },
] as const;

/** Las cuatro letras en su regleta, con más luz cuantas más copias están en ese estado. */
function regleta(letras: readonly [Letra, Letra]): readonly Solido[] {
  return [
    {
      id: 'regleta',
      pieza: 'estados',
      forma: 'caja',
      en: [0, 0, FILA.letras],
      mide: [35, 0.3, 4],
      material: 'carton',
      turno: 0.9,
    },
    ...LETRAS.map(({ letra, pieza, nombre }, lugar): Solido => {
      const cuantas = letras.filter((una) => una === letra).length;
      return {
        id: `letra-${letra}`,
        pieza,
        forma: 'caja',
        en: [(lugar - 1.5) * 8.4, 0.3, FILA.letras],
        mide: [7.8, 0.3, 3.2],
        material: 'papel',
        ...(cuantas > 0 && { luz: cuantas * 0.35 }),
        aparte: [(lugar - 1.5) * 0.6, 1.6, 0],
        turno: 0.92,
        impresos: [
          { texto: letra, en: [0, -0.4], cuerpo: 1.7, letra: 'codigo' },
          { texto: nombre, en: [0, 1.05], cuerpo: 0.7 },
        ],
      };
    }),
  ];
}

const enLaRed = (quien: Quien): number => (quien === 'l3' ? -2 : centroDe(quien));
const SOBRE_LOS_CABLES = BARRA.y + BARRA.alto;

/** Los dos mensajes. Cuando no hay ninguno, esperan apagados en un extremo de la red. */
function mensajes({ pide, viaja }: Momento): readonly Solido[] {
  const aparte: V3 = [0, 2.4, 0];
  return [
    {
      id: 'peticion',
      pieza: 'red/peticion',
      forma: 'caja',
      en: [pide === null ? 24.6 : enLaRed(pide.quien) + 6, SOBRE_LOS_CABLES, FILA.red],
      mide: [4.4, 0.3, 1.6],
      material: pide === null ? 'papel' : 'dato',
      luz: pide === null ? 0 : 1,
      aparte,
      turno: 0.6,
      impresos: pide === null ? [{ texto: 'sin petición', en: [0, 0], cuerpo: 0.6 }] : impreso(pide.que, 1),
    },
    {
      id: 'en-camino',
      pieza: 'red/linea-en-camino',
      forma: 'caja',
      en: [viaja === null ? -24 : (enLaRed(viaja.de) + enLaRed(viaja.a)) / 2 - 3, SOBRE_LOS_CABLES, FILA.red],
      mide: [0.09, 0.4, 1.6],
      material: viaja === null ? 'papel' : 'dato',
      luz: viaja === null ? 0 : 1,
      copias: { cuantas: [BYTES, 1, 1], paso: [viaja === null ? 0.05 : 0.13, 0, 0] },
      aparte,
      turno: 0.65,
    },
  ];
}

const QUIETOS: readonly Solido[] = [...NUCLEOS.flatMap(circuitos), ...COMUN];

/** Entera en la pieza de la que se habla y un rastro en las que ya se han contado. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const contados = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(contados.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const ahora = momento(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined || solido.luz !== undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [-0.5, 1, 5], distancia: 99, grados: -16, altura: 46 },
    solidos: [
      ...QUIETOS,
      ...NUCLEOS.flatMap((nucleo) => [
        ...campos(nucleo, ahora.letras[nucleo]),
        esperando(nucleo, ahora.esperan[nucleo]),
      ]),
      ...mensajes(ahora),
      ...regleta(ahora.letras),
    ].map(conLuz),
  };
}
