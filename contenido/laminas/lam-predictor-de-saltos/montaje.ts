/**
 * La parte del núcleo que adivina, montada como un patio de vías.
 *
 * Las instrucciones buscadas son tarjetas de papel que hacen cola delante. Detrás están las tablas que proponen
 * por dónde seguir, y un cambio de vías de cobre deja pasar una sola propuesta. Lo que hay guardado se ve: la
 * BTB tiene sus 1536 fichas y la tabla de indirectos, sus 3072; los dieciséis contadores son vasos que se llenan
 * de 0 a 3, y la pila de vueltas es un montón de tarjetas que crece y mengua.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'un-salto-conocido' | 'una-llamada-y-su-vuelta' | 'un-fallo';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const INICIAL: Estado = { recorrido: 'un-salto-conocido', paso: null };

type Via = 'debajo' | 'btb' | 'pila' | 'indirectos';

/** Lo que cambia de un paso a otro. */
interface Momento {
  readonly direccion: number;
  readonly historia: string;
  readonly contador: number;
  /** Cuántas direcciones de vuelta hay apiladas. */
  readonly apiladas: number;
  readonly via: Via;
  readonly cola: readonly Tarjeta[];
}
interface Tarjeta {
  readonly texto: string;
  /** Entró detrás de una apuesta mala. */
  readonly sobra?: boolean;
}

const VUELTA: readonly Tarjeta[] = [{ texto: 'imul' }, { texto: 'add' }, { texto: 'sub' }, { texto: 'jnz' }];
const OTRA: readonly Tarjeta[] = [{ texto: 'imul' }, { texto: 'add' }, { texto: 'sub' }];
/** Al llegar por tercera vez al salto que cierra el bucle. */
const TERCERA: Momento = {
  direccion: 100,
  historia: '1011',
  contador: 3,
  apiladas: 3,
  via: 'debajo',
  cola: VUELTA,
};

const PASOS: Readonly<Record<Estado['recorrido'], (paso: number) => Momento>> = {
  'un-salto-conocido': (paso) => ({
    ...TERCERA,
    via: paso >= 5 ? 'btb' : 'debajo',
    cola: paso >= 6 ? [...VUELTA, ...OTRA] : VUELTA,
  }),
  'una-llamada-y-su-vuelta': (paso) => ({
    ...TERCERA,
    direccion: paso >= 3 ? 212 : 100,
    apiladas: paso >= 1 && paso < 4 ? 4 : 3,
    via: paso >= 5 ? 'pila' : 'btb',
    cola: [
      { texto: 'mov' },
      { texto: 'call' },
      ...(paso >= 2 ? [{ texto: 'lea' }, { texto: 'ret' }] : []),
      ...(paso >= 5 ? [{ texto: 'mov' }] : []),
    ],
  }),
  'un-fallo': (paso) => ({
    ...TERCERA,
    direccion: paso >= 6 ? 102 : 100,
    historia: paso >= 5 ? '0110' : '1011',
    contador: paso >= 4 ? 2 : 3,
    via: paso >= 6 ? 'debajo' : 'btb',
    cola: paso >= 1 && paso < 3 ? [...VUELTA, ...OTRA.map(({ texto }) => ({ texto, sobra: true }))] : VUELTA,
  }),
};

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];
const enBinario = (numero: number): string => numero.toString(2).padStart(7, '0');

const DELANTE = 11;
const SUELO = 0.4;

/** El tapete en el que se apoya todo, y las dos tablas grandes con todas sus fichas. */
const BTB: V3 = [-15, SUELO, -4];
const FILAS_DE_LA_BTB = 24;
const COLUMNAS_DE_LA_BTB = 64;
const INDIRECTOS: V3 = [15, SUELO, -9];
const QUIETOS: readonly Solido[] = [
  { id: 'tapete', forma: 'caja', en: [0, 0, 1], mide: [52, SUELO, 32], material: 'carton', turno: 1 },
  {
    id: 'mueble-de-la-btb',
    pieza: 'btb',
    forma: 'caja',
    en: BTB,
    mide: [COLUMNAS_DE_LA_BTB * 0.2 + 1, 0.4, FILAS_DE_LA_BTB * 0.28 + 0.8],
    material: 'silicio',
    aparte: [-3, 0.6, 0],
    turno: 0.2,
  },
  {
    id: 'fichas-de-la-btb',
    pieza: 'btb',
    forma: 'caja',
    en: [
      BTB[0] - ((COLUMNAS_DE_LA_BTB - 1) * 0.2) / 2,
      SUELO + 0.4,
      BTB[2] - ((FILAS_DE_LA_BTB - 1) * 0.28) / 2,
    ],
    mide: [0.12, 0.55, 0.2],
    material: 'papel',
    copias: { cuantas: [COLUMNAS_DE_LA_BTB, 1, FILAS_DE_LA_BTB], paso: [0.2, 0, 0.28] },
    aparte: [-3, 2, 0],
    turno: 0.25,
  },
  {
    id: 'mueble-de-los-indirectos',
    pieza: 'indirectos',
    forma: 'caja',
    en: INDIRECTOS,
    mide: [13.6, 0.4, 5.6],
    material: 'silicio',
    tono: 0.2,
    aparte: [3, 0.6, -1],
    turno: 0.5,
  },
  {
    id: 'fichas-de-los-indirectos',
    pieza: 'indirectos',
    forma: 'caja',
    en: [INDIRECTOS[0] - (127 * 0.1) / 2, SUELO + 0.4, INDIRECTOS[2] - (23 * 0.21) / 2],
    mide: [0.06, 0.45, 0.15],
    material: 'papel',
    copias: { cuantas: [128, 1, 24], paso: [0.1, 0, 0.21] },
    aparte: [3, 1.8, -1],
    turno: 0.55,
  },
];

/** La ficha de la BTB que toca, sacada y ampliada, con sus tres campos. */
function entrada({ direccion }: Momento): readonly Solido[] {
  const [texto, clase, destino] = direccion === 212 ? ['212', 'ret', '148'] : ['100', 'si/no', '88'];
  const campos = [
    { nombre: 'sitio', texto, ancho: 2.4 },
    { nombre: 'clase', texto: clase, ancho: 3 },
    { nombre: 'destino', texto: destino, ancho: 2.4 },
  ];
  let borde = BTB[0] - 4;
  return campos.map(({ nombre, texto: escrito, ancho }, lugar): Solido => {
    const centro = borde + ancho / 2;
    borde += ancho + 0.1;
    return {
      id: `entrada-${nombre}`,
      pieza: 'entrada',
      forma: 'caja',
      en: [centro, 3.4, BTB[2] + 1],
      mide: [ancho, 0.18, 1.8],
      giro: [18, 0, 0],
      material: 'papel',
      tono: lugar === 1 ? -0.25 : 0.2,
      aparte: [(lugar - 1) * 0.8, 1.6, 0.6],
      turno: 0.1,
      impresos: impreso(escrito, 0.95),
    };
  });
}

const direccion = ({ direccion: numero }: Momento): readonly Solido[] => [
  {
    id: 'direccion',
    pieza: 'direccion',
    forma: 'caja',
    en: [-17, SUELO, DELANTE],
    mide: [9, 0.3, 3],
    material: 'laca',
    aparte: [-1.5, 1, 1],
    turno: 0,
    impresos: [
      { texto: String(numero), en: [0, -0.5], cuerpo: 1.3, letra: 'codigo', tinta: 'claro' },
      { texto: enBinario(numero), en: [0, 0.8], cuerpo: 0.7, letra: 'codigo', tinta: 'claro' },
    ],
  },
];

const PRIMER_BIT = -3.6;
const ENTRE_BITS = 1.7;

/** Cuatro lengüetas: de pie cuando el salto se tomó, tumbadas cuando no. */
const historia = ({ historia: bits }: Momento): readonly Solido[] =>
  Array.from(bits, (bit, i): Solido => ({
    id: `bit-${String(i)}`,
    pieza: 'historia',
    forma: 'caja',
    en: [PRIMER_BIT + i * ENTRE_BITS, SUELO, -11],
    mide: [1.4, 0.2, 2],
    giro: [bit === '1' ? 62 : 0, 0, 0],
    material: 'papel',
    tono: bit === '1' ? 0.4 : -0.3,
    aparte: [0, 1.5, -1.5],
    turno: 0.3,
    impresos: impreso(bit === '1' ? 'S' : 'N', 1),
  }));

const PUERTAS: readonly Solido[] = Array.from({ length: 4 }, (_, i): readonly Solido[] => {
  const x = PRIMER_BIT + i * ENTRE_BITS;
  return [
    {
      id: `puerta-${String(i)}`,
      pieza: 'mezcla',
      forma: 'cilindro',
      en: [x, SUELO, -7.4],
      mide: [1.1, 0.7, 1.1],
      material: 'cobre',
      aparte: [0, 1.2, 0],
      turno: 0.35,
      impresos: impreso('⊕', 0.8),
    },
    {
      id: `hilo-de-historia-${String(i)}`,
      pieza: 'historia',
      forma: 'hilo',
      en: [x, SUELO + 0.2, -9.9],
      hasta: [x, SUELO + 0.6, -7.9],
      radio: 0.06,
      arco: 0.3,
      material: 'cobre',
      turno: 0.3,
    },
    {
      id: `hilo-de-direccion-${String(i)}`,
      pieza: 'direccion',
      forma: 'hilo',
      en: [-14.6 + i * 0.5, SUELO + 0.4, DELANTE - 1.4],
      hasta: [x - 0.3, SUELO + 0.7, -7.2],
      radio: 0.05,
      arco: 4,
      material: 'estaño',
      turno: 0.05,
    },
  ];
}).flat();

const CONTADORES = 16;
const PRIMERO = 96;
const MIRADO = 111;
/** Los del bucle de cuatro vueltas, ya aprendido. Los que no se han usado siguen en 1. */
const APRENDIDOS: ReadonlyMap<number, number> = new Map([
  [99, 0],
  [105, 3],
  [106, 3],
]);
const sitioDelContador = (i: number): V3 => [-4.1 + (i % 8) * 1.18, SUELO, -4.2 + Math.floor(i / 8) * 1.9];

const contadores = ({ contador }: Momento): readonly Solido[] => [
  {
    id: 'bandeja-de-contadores',
    pieza: 'contadores',
    forma: 'caja',
    en: [0.03, SUELO, -3.25],
    mide: [10, 0.15, 4.2],
    material: 'silicio',
    tono: 0.3,
    aparte: [0, 0.4, 0],
    turno: 0.4,
  },
  ...Array.from({ length: CONTADORES }, (_, i): Solido => {
    const numero = PRIMERO + i;
    const vale = numero === MIRADO ? contador : (APRENDIDOS.get(numero) ?? 1);
    const [x, y, z] = sitioDelContador(i);
    return {
      id: `contador-${String(numero)}`,
      pieza: numero === MIRADO ? 'contador' : 'contadores',
      forma: 'vaso',
      en: [x, y + 0.15, z],
      mide: [0.95, 1.2, 0.95],
      pared: 0.1,
      lleno: vale / 3,
      material: 'vidrio',
      aparte: [0, 1.6 + (numero === MIRADO ? 1.6 : 0), 0],
      turno: 0.45,
    };
  }),
];

const PILA: V3 = [12, SUELO, 0.5];
const GROSOR = 0.22;
const VUELTAS = ['40', '148', '96', '104'];

const pila = ({ apiladas }: Momento): readonly Solido[] => [
  {
    id: 'hueco-de-la-pila',
    pieza: 'pila',
    forma: 'vaso',
    en: PILA,
    mide: [4.6, 32 * GROSOR, 3.4],
    pared: 0.12,
    material: 'vidrio',
    aparte: [2, 0.5, 0],
    turno: 0.6,
  },
  ...VUELTAS.slice(0, apiladas).map((texto, i): Solido => ({
    id: `vuelta-${String(i)}`,
    pieza: 'pila',
    forma: 'caja',
    en: [PILA[0], SUELO + 0.15 + i * GROSOR, PILA[2]],
    mide: [4, GROSOR * 0.8, 2.8],
    material: 'papel',
    tono: i % 2 === 0 ? 0.2 : -0.1,
    aparte: [2, 0.9 + i * 0.9, 1.4],
    turno: 0.65,
    impresos: impreso(texto, 1.1),
  })),
];

/** Las cuatro vías acaban en el mismo punto. La aguja, de oro, une ese punto con la elegida. */
const CAMBIO: V3 = [2, SUELO, 5.6];
const ENTRADAS: Readonly<Record<Via, V3>> = {
  btb: [-7.5, SUELO, 1.6],
  debajo: [-3, SUELO, 1.2],
  pila: [7.6, SUELO, 1.4],
  indirectos: [10, SUELO, -5.6],
};
const a = (desde: V3, hasta: V3, parte: number): V3 => [
  desde[0] + (hasta[0] - desde[0]) * parte,
  desde[1] + (hasta[1] - desde[1]) * parte,
  desde[2] + (hasta[2] - desde[2]) * parte,
];
const VIAS: readonly Solido[] = Object.entries(ENTRADAS).map(([via, desde]): Solido => ({
  id: `via-${via}`,
  pieza: 'eleccion',
  forma: 'hilo',
  en: [desde[0], SUELO + 0.15, desde[2]],
  hasta: a([desde[0], SUELO + 0.15, desde[2]], [CAMBIO[0], SUELO + 0.15, CAMBIO[2]], 0.62),
  radio: 0.12,
  arco: 0,
  material: 'cobre',
  turno: 0.7,
}));

function cambio({ via }: Momento): readonly Solido[] {
  const desde = ENTRADAS[via];
  return [
    ...VIAS,
    {
      id: 'eje-del-cambio',
      pieza: 'eleccion',
      forma: 'cilindro',
      en: CAMBIO,
      mide: [1.4, 0.7, 1.4],
      material: 'cobre',
      aparte: [0, 1.4, 0],
      turno: 0.7,
    },
    {
      id: 'aguja',
      pieza: 'eleccion',
      forma: 'hilo',
      en: [CAMBIO[0], SUELO + 0.75, CAMBIO[2]],
      hasta: a([desde[0], SUELO + 0.2, desde[2]], [CAMBIO[0], SUELO + 0.75, CAMBIO[2]], 0.36),
      radio: 0.2,
      arco: 0,
      material: 'oro',
      aparte: [0, 1.4, 0],
      turno: 0.7,
    },
    {
      id: 'vuelta-a-la-direccion',
      pieza: 'eleccion',
      forma: 'hilo',
      en: [CAMBIO[0], SUELO + 0.4, CAMBIO[2] + 0.6],
      hasta: [-14, SUELO + 0.4, DELANTE - 1.2],
      radio: 0.12,
      arco: 1.2,
      material: 'cobre',
      turno: 0.7,
    },
  ];
}

const HUECO = 3.2;
const cola = ({ cola: tarjetas }: Momento): readonly Solido[] =>
  tarjetas.map(({ texto, sobra = false }, i): Solido => ({
    id: `tarjeta-${String(i)}`,
    pieza: 'cola',
    forma: 'caja',
    en: [12.4 - i * HUECO, SUELO + (sobra ? 0.5 : 0.1), DELANTE],
    mide: [2.8, 0.14, 2.2],
    giro: [sobra ? 16 : 0, 0, 0],
    material: 'papel',
    tono: sobra ? -0.6 : 0.3,
    aparte: [0, 1.2 + 0.2 * i, 1.5],
    turno: 0.8,
    impresos: impreso(texto, 0.9),
  }));

const COMPROBACION: readonly Solido[] = [
  {
    id: 'unidad-de-saltos',
    pieza: 'comprobacion',
    forma: 'caja',
    en: [19, SUELO, DELANTE - 0.5],
    mide: [4.6, 1.6, 4.6],
    material: 'silicio',
    tono: 0.6,
    aparte: [2, 1, 1],
    turno: 0.9,
    impresos: [{ texto: '¿acertó?', en: [0, 0], cuerpo: 0.9, letra: 'interfaz', tinta: 'claro' }],
  },
  {
    id: 'aviso-de-la-unidad',
    pieza: 'comprobacion',
    forma: 'hilo',
    en: [19, SUELO + 1.7, DELANTE - 2],
    hasta: [4.6, SUELO + 1.2, -2.2],
    radio: 0.06,
    arco: 5,
    material: 'estaño',
    turno: 0.9,
  },
];

export const momentoDe = ({ recorrido, paso }: Estado): Momento => PASOS[recorrido](paso ?? 0);

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const vistos = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(vistos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.2]));
}

export function montaje(estado: Estado): Montaje {
  const momento = momentoDe(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  const solidos = [
    ...QUIETOS,
    ...entrada(momento),
    ...direccion(momento),
    ...historia(momento),
    ...PUERTAS,
    ...contadores(momento),
    ...pila(momento),
    ...cambio(momento),
    ...cola(momento),
    ...COMPROBACION,
  ];
  return {
    metros: 0.01,
    pose: { mira: [0, 0.5, 1], distancia: 66, grados: -14, altura: 46 },
    solidos: solidos.map(conLuz),
  };
}
