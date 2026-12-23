/**
 * Dos núcleos con su búfer y su L1, y detrás lo que ven todos.
 *
 * Los circuitos son de silicio y las instrucciones, de papel. Las cantidades son las de Zen 4: 64 sitios en cada
 * búfer, 512 líneas en cada L1, en 64 conjuntos de ocho, y 64 bytes en cada línea común. La forma de las piezas no
 * la publica AMD y es de la lámina.
 *
 * Cada escritura es una ficha con luz, siempre la misma. Está encima de su instrucción, en el búfer o en la caché, y
 * lo que lee cada núcleo se calcula mirando dónde están las dos fichas.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

type Nucleo = 0 | 1;
/** Por dónde va una escritura. Hasta que no llega a la caché solo la ve quien la hizo. */
type Sitio = 'programa' | 'bufer' | 'cache';

/** Lo que ocurre en un paso. Con `suya`, el núcleo lee lo que él mismo ha escrito y no la bandera del otro. */
interface Suceso {
  readonly pasan?: readonly (readonly [nucleo: Nucleo, sitio: Sitio])[];
  readonly lee?: Nucleo;
  readonly suya?: boolean;
}

/** Uno por cada paso de los recorridos de la lámina. */
export const HISTORIAS = {
  'los-dos-leen-cero': [
    {},
    { pasan: [[0, 'bufer']] },
    { pasan: [[1, 'bufer']] },
    {},
    { lee: 0 },
    { lee: 1 },
    {
      pasan: [
        [0, 'cache'],
        [1, 'cache'],
      ],
    },
  ],
  'uno-detras-de-otro': [{}, { pasan: [[0, 'cache']] }, { lee: 0 }, { pasan: [[1, 'bufer']] }, { lee: 1 }],
  'con-barrera': [
    {},
    {
      pasan: [
        [0, 'bufer'],
        [1, 'bufer'],
      ],
    },
    {},
    {
      pasan: [
        [0, 'cache'],
        [1, 'cache'],
      ],
    },
    { lee: 0 },
  ],
  'leer-lo-propio': [{ pasan: [[0, 'bufer']] }, {}, { lee: 0, suya: true }, { lee: 1 }],
} as const satisfies Readonly<Record<string, readonly Suceso[]>>;
export type Recorrido = keyof typeof HISTORIAS;

export interface Estado {
  readonly recorrido: Recorrido;
  /** Paso del recorrido en el que se está. `null` en reposo, con las dos escrituras en su búfer. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'los-dos-leen-cero', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(HISTORIAS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

const NUCLEOS = [0, 1] as const;
const VARIABLE = ['x', 'y'] as const;
const REGISTRO = ['r1', 'r2'] as const;
const elOtro = (nucleo: Nucleo): Nucleo => (nucleo === 0 ? 1 : 0);

export interface Momento {
  readonly escrituras: readonly [Sitio, Sitio];
  readonly leido: readonly [0 | 1 | null, 0 | 1 | null];
}

/** Lo que hay en cada sitio después de un paso, sin nada escrito a mano. */
export function momento({ recorrido, paso }: Estado): Momento {
  if (paso === null) return { escrituras: ['bufer', 'bufer'], leido: [null, null] };
  const historia: readonly Suceso[] = HISTORIAS[recorrido];
  const escrituras: [Sitio, Sitio] = ['programa', 'programa'];
  const leido: [0 | 1 | null, 0 | 1 | null] = [null, null];
  for (const { pasan = [], lee, suya = false } of historia.slice(0, paso + 1)) {
    for (const [nucleo, sitio] of pasan) escrituras[nucleo] = sitio;
    if (lee === undefined) continue;
    const desde = escrituras[suya ? lee : elOtro(lee)];
    leido[lee] = desde === 'cache' || (suya && desde === 'bufer') ? 1 : 0;
  }
  return { escrituras, leido };
}

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.6;
const centroDe = (nucleo: Nucleo): number => (nucleo === 0 ? -13 : 13);
const ALTO_DEL_PAPEL = 0.3;

/** De delante a atrás: el programa, el búfer y la caché. */
const FILA = { lectura: 11.4, barrera: 9.6, escritura: 7.4, bufer: 2.4, cache: -4.6 } as const;
/** Detrás de los dos núcleos. */
const COMUN = -17;
const PROGRAMA = { ancho: 9, fondo: 1.8, lado: -5 } as const;

export const SITIOS_DEL_BUFER = 64;
const RANURA = 0.3;
const primeraRanura = (nucleo: Nucleo): number => centroDe(nucleo) - ((SITIOS_DEL_BUFER - 1) * RANURA) / 2;

export const CONJUNTOS = 64;
export const VIAS = 8;
const ENTRE_VIAS = 0.68;

/** La mitad de las vías. El motor solo da volumen a todas las copias de una retícula si no pasan de 256. */
const VIAS_POR_BANDA = VIAS / 2;
const BANDAS = [0, 1] as const;

function circuitos(nucleo: Nucleo): readonly Solido[] {
  const este = `nucleo-${nucleo}`;
  const x = centroDe(nucleo);
  return [
    {
      id: `${este}-dado`,
      pieza: este,
      forma: 'caja',
      en: [x, 0, 2],
      mide: [23, SUELO, 21],
      material: 'silicio',
      tono: -0.3,
      turno: 0,
    },
    {
      id: `${este}-escritura`,
      pieza: `${este}/escritura`,
      forma: 'caja',
      en: [x + PROGRAMA.lado, SUELO, FILA.escritura],
      mide: [PROGRAMA.ancho, ALTO_DEL_PAPEL, PROGRAMA.fondo],
      material: 'papel',
      aparte: [0, 1.6, 0.6],
      turno: 0.1,
      impresos: impreso(`${VARIABLE[nucleo]} = 1`, 1),
    },
    {
      id: `${este}-peine`,
      pieza: `${este}/bufer`,
      forma: 'caja',
      en: [x, SUELO, FILA.bufer],
      mide: [SITIOS_DEL_BUFER * RANURA + 0.8, 0.3, 3],
      material: 'silicio',
      tono: 0.3,
      aparte: [0, 2.4, 0],
      turno: 0.2,
    },
    {
      id: `${este}-ranuras`,
      pieza: `${este}/bufer`,
      forma: 'caja',
      en: [primeraRanura(nucleo), SUELO + 0.3, FILA.bufer],
      mide: [0.08, 0.7, 2.6],
      material: 'silicio',
      tono: 0.6,
      copias: { cuantas: [SITIOS_DEL_BUFER, 1, 1], paso: [RANURA, 0, 0] },
      aparte: [0, 2.4, 0],
      turno: 0.2,
    },
    {
      id: `${este}-l1`,
      pieza: `${este}/cache`,
      forma: 'caja',
      en: [x, SUELO, FILA.cache],
      mide: [CONJUNTOS * RANURA + 0.8, 0.3, VIAS * ENTRE_VIAS + 0.6],
      material: 'silicio',
      tono: 0.15,
      aparte: [0, 1.6, -1],
      turno: 0.5,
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
      copias: { cuantas: [CONJUNTOS, 1, VIAS_POR_BANDA], paso: [RANURA, 0, ENTRE_VIAS] },
      aparte: [0, 2.8, -1],
      turno: 0.55,
    })),
    {
      id: `${este}-hilo-a-la-cache`,
      pieza: `${este}/bufer`,
      forma: 'hilo',
      en: [primeraRanura(nucleo), SUELO + 1, FILA.bufer - 1.4],
      hasta: [primeraRanura(nucleo), SUELO + 0.8, FILA.cache + 2.8],
      radio: 0.08,
      arco: 0.8,
      material: 'papel',
      turno: 0.45,
    },
    {
      id: `${este}-hilo-del-reenvio`,
      pieza: `${este}/reenvio`,
      forma: 'hilo',
      en: [x + 4, SUELO + 1, FILA.bufer + 1.4],
      hasta: [x + 6, SUELO + 0.5, FILA.lectura - 0.9],
      radio: 0.16,
      arco: 2.6,
      material: 'cobre',
      aparte: [0, 3, 0],
      turno: 0.4,
    },
    {
      id: `${este}-hilo-a-lo-comun`,
      pieza: `${este}/cache`,
      forma: 'hilo',
      en: [x, SUELO + 0.3, FILA.cache - 3],
      hasta: [x / 2, 0.6, COMUN + 4],
      radio: 0.12,
      arco: 1.2,
      material: 'cobre',
      turno: 0.65,
    },
  ];
}

const BYTES_DE_LINEA = 64;
const BYTES_DE_BANDERA = 4;
const BYTE = 0.18;
const centroDeLaLinea = (nucleo: Nucleo): number => (nucleo === 0 ? -7.4 : 7.4);
const primerByte = (nucleo: Nucleo): number => centroDeLaLinea(nucleo) - ((BYTES_DE_LINEA - 1) * BYTE) / 2;

const TAPETE: Solido = {
  id: 'tapete',
  pieza: 'comun',
  forma: 'caja',
  en: [0, 0, COMUN],
  mide: [31, 0.4, 7.6],
  material: 'carton',
  turno: 0.7,
};

const QUIETOS: readonly Solido[] = [...NUCLEOS.flatMap(circuitos), TAPETE];

/** La línea de cada bandera, con sus 64 bytes. Los cuatro primeros son la bandera. */
function linea(nucleo: Nucleo, sitio: Sitio): readonly Solido[] {
  const llegada = sitio === 'cache';
  const aparte: V3 = [centroDeLaLinea(nucleo) / 6, 2.4, 0];
  return [
    {
      id: `linea-${VARIABLE[nucleo]}`,
      pieza: 'comun/lineas',
      forma: 'caja',
      en: [centroDeLaLinea(nucleo), 0.4, COMUN],
      mide: [BYTES_DE_LINEA * BYTE + 0.8, 0.2, 5],
      material: 'papel',
      aparte,
      turno: 0.8,
      impresos: [
        { texto: `${VARIABLE[nucleo]} = ${llegada ? 1 : 0}`, en: [0, 1.2], cuerpo: 1.4, letra: 'codigo' },
      ],
    },
    {
      id: `bandera-${VARIABLE[nucleo]}`,
      pieza: 'comun/lineas',
      forma: 'caja',
      en: [primerByte(nucleo), 0.6, COMUN - 1.4],
      mide: [0.13, 0.4, 1],
      material: 'dato',
      luz: llegada ? 1 : 0,
      copias: { cuantas: [BYTES_DE_BANDERA, 1, 1], paso: [BYTE, 0, 0] },
      aparte,
      turno: 0.8,
    },
    {
      id: `resto-${VARIABLE[nucleo]}`,
      pieza: 'comun/lineas',
      forma: 'caja',
      en: [primerByte(nucleo) + BYTES_DE_BANDERA * BYTE, 0.6, COMUN - 1.4],
      mide: [0.13, 0.25, 1],
      material: 'papel',
      tono: -0.3,
      copias: { cuantas: [BYTES_DE_LINEA - BYTES_DE_BANDERA, 1, 1], paso: [BYTE, 0, 0] },
      aparte,
      turno: 0.8,
    },
  ];
}

/** Dónde está la ficha de una escritura, y de qué pieza forma parte ahí. */
const PARADAS = {
  programa: { pieza: 'escritura', x: PROGRAMA.lado, y: SUELO + ALTO_DEL_PAPEL, z: FILA.escritura },
  bufer: { pieza: 'bufer/pendiente', x: -6.6, y: SUELO + 1.1, z: FILA.bufer },
  cache: { pieza: 'cache', x: -6.6, y: SUELO + 0.75, z: FILA.cache },
} as const satisfies Readonly<Record<Sitio, unknown>>;

function ficha(nucleo: Nucleo, sitio: Sitio): Solido {
  const { pieza, x, y, z } = PARADAS[sitio];
  return {
    id: `ficha-${VARIABLE[nucleo]}`,
    pieza: `nucleo-${nucleo}/${pieza}`,
    forma: 'caja',
    en: [centroDe(nucleo) + x, y, z],
    mide: [6, 0.3, 1.5],
    material: 'dato',
    luz: 1,
    aparte: [0, 4.2, 0],
    turno: 0.3,
    impresos: [{ texto: `${VARIABLE[nucleo]} = 1`, en: [0, 0], cuerpo: 0.9, letra: 'codigo' }],
  };
}

/** La segunda instrucción, con el registro al lado para apuntar lo que se ha leído. */
function lectura(nucleo: Nucleo, valor: 0 | 1 | null, suya: boolean): readonly Solido[] {
  const pieza = `nucleo-${nucleo}/lectura`;
  const x = centroDe(nucleo);
  const aparte: V3 = [0, 1.6, 1.4];
  const mirada = VARIABLE[suya ? nucleo : elOtro(nucleo)];
  return [
    {
      id: `nucleo-${nucleo}-lectura`,
      pieza,
      forma: 'caja',
      en: [x + PROGRAMA.lado, SUELO, FILA.lectura],
      mide: [PROGRAMA.ancho, ALTO_DEL_PAPEL, PROGRAMA.fondo],
      material: 'papel',
      tono: 0.2,
      aparte,
      turno: 0.15,
      impresos: impreso(`${REGISTRO[nucleo]} = ${mirada}`, 1),
    },
    {
      id: `nucleo-${nucleo}-registro`,
      pieza,
      forma: 'caja',
      en: [x + 6, SUELO, FILA.lectura],
      mide: [7, ALTO_DEL_PAPEL, PROGRAMA.fondo],
      material: valor === null ? 'papel' : 'dato',
      luz: valor === null ? 0 : 0.6,
      aparte,
      turno: 0.15,
      impresos: impreso(`${REGISTRO[nucleo]}: ${valor ?? '?'}`, 1),
    },
  ];
}

/**
 * Tumbada delante de los núcleos mientras no se usa. En su recorrido se levanta entre las dos instrucciones, reclinada
 * como un atril: vertical, el rótulo quedaría en la cara de sombra.
 */
const RECLINADA = 45;
function barrera(nucleo: Nucleo, puesta: boolean): Solido {
  const x = centroDe(nucleo) + PROGRAMA.lado;
  return {
    id: `barrera-${nucleo}`,
    pieza: 'barrera',
    forma: 'caja',
    en: puesta
      ? [x, SUELO + (PROGRAMA.fondo / 2) * Math.sin((RECLINADA * Math.PI) / 180), FILA.barrera]
      : [x, 0, 15],
    mide: [PROGRAMA.ancho, 0.2, PROGRAMA.fondo],
    giro: puesta ? [RECLINADA, 0, 0] : [0, 0, 0],
    material: 'carton',
    tono: -0.1,
    aparte: [0, 2.6, 0.6],
    turno: 0.6,
    impresos: impreso('barrera', 1.25),
  };
}

/** Entera en la pieza de la que se habla y un rastro en las que ya se han contado. Las fichas llevan la suya. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const contados = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(contados.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const { escrituras, leido } = momento(estado);
  const luz = luces(estado);
  const suya = estado.recorrido === 'leer-lo-propio' && estado.paso !== null;
  const sueltos = NUCLEOS.flatMap((nucleo): readonly Solido[] => [
    ficha(nucleo, escrituras[nucleo]),
    ...lectura(nucleo, leido[nucleo], suya && nucleo === 0),
    barrera(nucleo, estado.recorrido === 'con-barrera' && estado.paso !== null),
    ...linea(nucleo, escrituras[nucleo]),
  ]);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined || solido.luz !== undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 4], distancia: 92, grados: -18, altura: 44 },
    solidos: [...QUIETOS, ...sueltos].map(conLuz),
  };
}
