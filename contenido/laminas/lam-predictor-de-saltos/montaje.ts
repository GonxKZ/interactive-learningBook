/**
 * La parte del núcleo que adivina, montada como un patio de vías.
 *
 * Las instrucciones buscadas son tarjetas de papel que hacen cola delante. Detrás están las tablas que proponen
 * por dónde seguir, y un cambio de vías de cobre deja pasar una sola propuesta. Lo que hay guardado se ve: la
 * BTB tiene sus 1536 fichas y la tabla de indirectos, sus 3072; cada contador es un montón de 0 a 3 monedas, y la
 * pila de vueltas, un casillero de 32 huecos que se llena por arriba.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'un-salto-conocido' | 'una-llamada-y-su-vuelta' | 'un-fallo';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'un-salto-conocido', paso: null };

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

const impreso = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'codigo' },
];
const enBinario = (numero: number): string => numero.toString(2).padStart(7, '0');

const SUELO = 0.4;
const DELANTE = 11.4;

/** Cuatro losas: a la izquierda, dónde se busca; en medio, si se toma; a la derecha, los otros destinos; delante, la cola. */
const LOSAS: readonly Solido[] = (
  [
    { id: 'losa-izquierda', en: [-16, 0, -2.4], mide: [17, SUELO, 19.6] },
    { id: 'losa-del-medio', en: [0, 0, -2.4], mide: [13.4, SUELO, 19.6] },
    { id: 'losa-derecha', en: [15.6, 0, -2.4], mide: [16.2, SUELO, 19.6] },
    { id: 'losa-de-la-cola', en: [-0.4, 0, DELANTE], mide: [48.2, SUELO, 6] },
  ] as const
).map((losa, i) => ({
  ...losa,
  forma: 'caja',
  material: 'carton',
  tono: i % 2 === 0 ? 0.1 : -0.15,
  turno: 1,
}));

const BTB: V3 = [-16, SUELO, -7];
const FILAS_DE_LA_BTB = 24;
const COLUMNAS_DE_LA_BTB = 64;
const INDIRECTOS: V3 = [15.6, SUELO, -8.6];
const QUIETOS: readonly Solido[] = [
  ...LOSAS,
  {
    id: 'mueble-de-la-btb',
    pieza: 'btb',
    forma: 'caja',
    en: BTB,
    mide: [COLUMNAS_DE_LA_BTB * 0.22 + 1, 0.4, FILAS_DE_LA_BTB * 0.3 + 0.8],
    material: 'silicio',
  },
  {
    id: 'fichas-de-la-btb',
    pieza: 'btb',
    forma: 'caja',
    en: [
      BTB[0] - ((COLUMNAS_DE_LA_BTB - 1) * 0.22) / 2,
      SUELO + 0.4,
      BTB[2] - ((FILAS_DE_LA_BTB - 1) * 0.3) / 2,
    ],
    mide: [0.13, 0.6, 0.21],
    material: 'papel',
    copias: { cuantas: [COLUMNAS_DE_LA_BTB, 1, FILAS_DE_LA_BTB], paso: [0.22, 0, 0.3] },
    aparte: [0, 2, 0],
    turno: 0.25,
  },
  {
    id: 'mueble-de-los-indirectos',
    pieza: 'indirectos',
    forma: 'caja',
    en: INDIRECTOS,
    mide: [14.4, 0.4, 5.6],
    material: 'silicio',
    tono: 0.2,
  },
  {
    id: 'fichas-de-los-indirectos',
    pieza: 'indirectos',
    forma: 'caja',
    en: [INDIRECTOS[0] - (127 * 0.106) / 2, SUELO + 0.4, INDIRECTOS[2] - (23 * 0.21) / 2],
    mide: [0.06, 0.45, 0.15],
    material: 'papel',
    copias: { cuantas: [128, 1, 24], paso: [0.106, 0, 0.21] },
    aparte: [0, 2, 0],
    turno: 0.55,
  },
];

/** La ficha de la BTB que toca, sacada y ampliada delante del mueble, con sus tres campos. */
function entrada({ direccion }: Momento): readonly Solido[] {
  const [texto, clase, destino] = direccion === 212 ? ['212', 'ret', '148'] : ['100', 'si/no', '88'];
  const campos = [
    { nombre: 'sitio', texto, ancho: 3.4 },
    { nombre: 'clase', texto: clase, ancho: 4.6 },
    { nombre: 'destino', texto: destino, ancho: 3.2 },
  ];
  let borde = BTB[0] - 7.4;
  return campos.map(({ nombre, texto: escrito, ancho }, lugar): Solido => {
    const centro = borde + ancho / 2;
    borde += ancho + 0.1;
    return {
      id: `entrada-${nombre}`,
      pieza: 'entrada',
      forma: 'caja',
      en: [centro, SUELO, 1.4],
      mide: [ancho, 0.3, 2.8],
      material: 'papel',
      tono: lugar === 1 ? -0.25 : 0.3,
      aparte: [(lugar - 1) * 0.6, 0, 0],
      turno: 0.1,
      impresos: impreso(escrito, 1.4),
    };
  });
}

const X_DE_LA_DIRECCION = -19;
const direccion = ({ direccion: numero }: Momento): readonly Solido[] => [
  {
    id: 'direccion',
    pieza: 'direccion',
    forma: 'caja',
    en: [X_DE_LA_DIRECCION, SUELO, DELANTE],
    mide: [9.4, 0.6, 4.4],
    material: 'laca',
  },
  {
    id: 'numero-de-la-direccion',
    pieza: 'direccion',
    forma: 'caja',
    en: [X_DE_LA_DIRECCION, SUELO + 0.6, DELANTE],
    mide: [8.6, 0.12, 3.6],
    material: 'papel',
    aparte: [0, 0.9, 0],
    turno: 0,
    impresos: [
      { texto: String(numero), en: [0, -0.65], cuerpo: 1.7, letra: 'codigo' },
      { texto: enBinario(numero), en: [0, 0.95], cuerpo: 1, letra: 'codigo' },
    ],
  },
];

const PRIMER_BIT = -3.9;
const ENTRE_BITS = 2.6;

/** Cuatro bloques: altos cuando el salto se tomó, bajos cuando no. */
const historia = ({ historia: bits }: Momento): readonly Solido[] =>
  Array.from(bits, (bit, i): Solido => ({
    id: `bit-${String(i)}`,
    pieza: 'historia',
    forma: 'caja',
    en: [PRIMER_BIT + i * ENTRE_BITS, SUELO, -10.4],
    mide: [2.2, bit === '1' ? 1.3 : 0.25, 2],
    material: 'papel',
    tono: bit === '1' ? 0.4 : -0.35,
    impresos: impreso(bit === '1' ? 'S' : 'N', 1.4),
  }));

const PUERTAS: readonly Solido[] = Array.from({ length: 4 }, (_, i): readonly Solido[] => {
  const x = PRIMER_BIT + i * ENTRE_BITS;
  return [
    {
      id: `puerta-${String(i)}`,
      pieza: 'mezcla',
      forma: 'cilindro',
      en: [x, SUELO, -6.6],
      mide: [1.7, 0.7, 1.7],
      material: 'cobre',
      impresos: impreso('⊕', 1.2),
    },
    {
      id: `hilo-de-historia-${String(i)}`,
      pieza: 'historia',
      forma: 'hilo',
      en: [x, SUELO + 0.2, -9.4],
      hasta: [x, SUELO + 0.5, -7.4],
      radio: 0.09,
      arco: 0.2,
      material: 'cobre',
    },
    {
      id: `hilo-de-direccion-${String(i)}`,
      pieza: 'direccion',
      forma: 'hilo',
      en: [X_DE_LA_DIRECCION + 3.9 + i * 0.3, SUELO + 0.6, DELANTE - 2.1],
      hasta: [x - 0.75, SUELO + 0.5, -6.2],
      radio: 0.06,
      arco: 2.4,
      material: 'estaño',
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
/** Cuánto vale cada contador, de 0 a 3. */
export const loQueVale = ({ contador }: Momento, numero: number): number =>
  numero === MIRADO ? contador : (APRENDIDOS.get(numero) ?? 1);

const MONEDA = 0.34;
/** Al subir, las monedas se adelantan. Si subieran en vertical, taparían los números de la fila de atrás. */
const conAdelanto = (sube: number): V3 => [0, sube, sube * 0.75];
/** Dos filas de ocho platos con su número. En cada uno hay tantas monedas como vale el contador. */
const contadores = (momento: Momento): readonly Solido[] =>
  Array.from({ length: CONTADORES }, (_, i): readonly Solido[] => {
    const numero = PRIMERO + i;
    const pieza = numero === MIRADO ? 'contador' : 'contadores';
    const x = -5.6 + (i % 8) * 1.6;
    const z = -3.65 + Math.floor(i / 8) * 3.35;
    const alto = numero === MIRADO ? 1.6 : 0;
    return [
      {
        id: `plato-${String(numero)}`,
        pieza,
        forma: 'caja',
        en: [x, SUELO, z],
        mide: [1.46, 0.16, 2.6],
        material: 'papel',
        tono: numero === MIRADO ? 0.4 : -0.1,
        impresos: impreso(String(numero), 0.62, [0, 0.9]),
      },
      ...Array.from({ length: loQueVale(momento, numero) }, (__, cual): Solido => ({
        id: `moneda-${String(numero)}-${String(cual)}`,
        pieza,
        forma: 'cilindro',
        en: [x, SUELO + 0.16 + cual * MONEDA, z - 0.25],
        mide: [1.15, MONEDA * 0.85, 1.15],
        material: 'oro',
        aparte: conAdelanto(0.5 + alto + cual * 0.45),
        turno: 0.45,
      })),
    ];
  }).flat();

const PILA: V3 = [17.6, SUELO, 1.2];
const GROSOR = 0.22;
/** Treinta y dos huecos por hilo, como en Zen 4. */
const HUECOS = 32;
const VUELTAS = ['40', '148', '96', '104'];
/** Cada hoja asoma por delante de la que tiene encima, para que se lean todas. */
const ASOMA = 1.15;

const pila = ({ apiladas }: Momento): readonly Solido[] => [
  ...[-2.45, 2.45].map((x, i): Solido => ({
    id: `lado-de-la-pila-${String(i)}`,
    pieza: 'pila',
    forma: 'caja',
    en: [PILA[0] + x, SUELO, PILA[2] - 0.6],
    mide: [0.35, HUECOS * GROSOR, 2.2],
    material: 'aluminio',
  })),
  {
    id: 'huecos-de-la-pila',
    pieza: 'pila',
    forma: 'caja',
    en: [PILA[0], SUELO + 0.02, PILA[2] - 1.6],
    mide: [4.55, 0.04, 0.2],
    material: 'aluminio',
    tono: -0.3,
    copias: { cuantas: [1, HUECOS, 1], paso: [0, GROSOR, 0] },
  },
  ...VUELTAS.slice(0, apiladas).map((texto, i): Solido => ({
    id: `vuelta-${String(i)}`,
    pieza: 'pila',
    forma: 'caja',
    en: [PILA[0], SUELO + 0.08 + i * GROSOR, PILA[2] + 0.4 + (VUELTAS.length - 1 - i) * ASOMA],
    mide: [4.4, GROSOR * 0.7, 3.6],
    material: 'papel',
    tono: i % 2 === 0 ? 0.3 : -0.15,
    aparte: [0, 0.6 + i * 0.9, 0],
    turno: 0.65,
    impresos: impreso(texto, 0.95, [0, 1.2]),
  })),
];

/**
 * Las cuatro vías llegan casi hasta el eje. La aguja, de oro, une el eje con la elegida. La de los indirectos baja
 * antes por el pasillo que hay entre dos losas, para no pasar por encima de los contadores.
 */
const CAMBIO: V3 = [0, SUELO, 4.6];
const ENTRADAS: Readonly<Record<Via, V3>> = {
  btb: [-11.3, SUELO + 0.3, 1.6],
  debajo: [-4.3, SUELO + 0.3, 5.6],
  pila: [15.2, SUELO + 0.5, 4.4],
  indirectos: [7.1, SUELO + 0.5, 1.4],
};
const SALIDA_DE_LOS_INDIRECTOS: V3 = [9.2, SUELO + 0.7, -5.6];
const entre = (desde: V3, hasta: V3, parte: number): V3 => [
  desde[0] + (hasta[0] - desde[0]) * parte,
  desde[1] + (hasta[1] - desde[1]) * parte,
  desde[2] + (hasta[2] - desde[2]) * parte,
];
const EJE: V3 = [CAMBIO[0], SUELO + 0.8, CAMBIO[2]];
/** A cuánto del eje se queda cada vía. */
const HASTA_LA_AGUJA = 2.6;
const finDe = (via: Via): V3 => {
  const desde = ENTRADAS[via];
  const largo = Math.hypot(desde[0] - EJE[0], desde[2] - EJE[2]);
  return entre(EJE, desde, HASTA_LA_AGUJA / largo);
};
const LAS_VIAS = ['btb', 'debajo', 'pila', 'indirectos'] as const;
const VIAS: readonly Solido[] = [
  ...LAS_VIAS.map((via): Solido => ({
    id: `via-${via}`,
    pieza: 'eleccion',
    forma: 'hilo',
    en: ENTRADAS[via],
    hasta: finDe(via),
    radio: 0.13,
    arco: 0.3,
    material: 'cobre',
    turno: 0.7,
  })),
  {
    id: 'bajada-de-los-indirectos',
    pieza: 'eleccion',
    forma: 'hilo',
    en: SALIDA_DE_LOS_INDIRECTOS,
    hasta: ENTRADAS.indirectos,
    radio: 0.13,
    material: 'cobre',
    turno: 0.7,
  },
  {
    id: 'bloque-de-debajo',
    pieza: 'eleccion',
    forma: 'caja',
    en: [-5.4, SUELO, 5.6],
    mide: [2.2, 0.25, 1.6],
    material: 'papel',
    turno: 0.7,
    impresos: impreso('+64', 0.9),
  },
  {
    id: 'eje-del-cambio',
    pieza: 'eleccion',
    forma: 'cilindro',
    en: CAMBIO,
    mide: [1.8, 0.7, 1.8],
    material: 'cobre',
    turno: 0.7,
  },
  {
    id: 'camino-hasta-la-direccion',
    pieza: 'eleccion',
    forma: 'hilo',
    en: [CAMBIO[0], SUELO + 0.4, CAMBIO[2] + 0.8],
    hasta: [X_DE_LA_DIRECCION + 4.6, SUELO + 0.4, DELANTE - 0.6],
    radio: 0.13,
    arco: 1,
    material: 'cobre',
    turno: 0.7,
  },
];

const cambio = ({ via }: Momento): readonly Solido[] => [
  ...VIAS,
  {
    id: 'aguja',
    pieza: 'eleccion',
    forma: 'hilo',
    en: EJE,
    hasta: finDe(via),
    radio: 0.24,
    arco: 0,
    material: 'oro',
    turno: 0.7,
  },
];

const X_DE_LA_PRIMERA = 13.4;
const ENTRE_TARJETAS = 3.7;
const cola = ({ cola: tarjetas }: Momento): readonly Solido[] =>
  tarjetas.map(({ texto, sobra = false }, i): Solido => ({
    id: `tarjeta-${String(i)}`,
    pieza: 'cola',
    forma: 'caja',
    en: [X_DE_LA_PRIMERA - i * ENTRE_TARJETAS, SUELO, DELANTE + (sobra ? 0.9 : 0)],
    mide: [3.4, 0.16, 3],
    giro: [0, sobra ? (i % 2 === 0 ? 7 : -6) : 0, 0],
    material: 'papel',
    tono: sobra ? -0.7 : 0.3,
    aparte: [0, 0.8, 0],
    turno: 0.8,
    impresos: impreso(texto, 1.05),
  }));

const X_DE_LA_UNIDAD = 20;
const COMPROBACION: readonly Solido[] = [
  {
    id: 'unidad-de-saltos',
    pieza: 'comprobacion',
    forma: 'caja',
    en: [X_DE_LA_UNIDAD, SUELO, DELANTE],
    mide: [6.4, 1.2, 4.6],
    material: 'silicio',
    tono: 0.6,
  },
  {
    id: 'pregunta-de-la-unidad',
    pieza: 'comprobacion',
    forma: 'caja',
    en: [X_DE_LA_UNIDAD, SUELO + 1.2, DELANTE],
    mide: [5.6, 0.1, 1.9],
    material: 'papel',
    aparte: [0, 1, 0],
    turno: 0.9,
    impresos: [{ texto: '¿acertó?', en: [0, 0], cuerpo: 1.1, letra: 'interfaz' }],
  },
  {
    id: 'aviso-de-la-unidad',
    pieza: 'comprobacion',
    forma: 'hilo',
    en: [X_DE_LA_UNIDAD - 3.2, SUELO + 0.8, DELANTE - 1.2],
    hasta: [6.4, SUELO + 0.3, -0.4],
    radio: 0.08,
    arco: 1.5,
    material: 'estaño',
    turno: 0.9,
  },
];

export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(PASOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

export const momentoDe = ({ recorrido, paso }: Estado): Momento => PASOS[recorrido](paso ?? 0);

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = pasosDe(lamina, recorrido);
  const vistos = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(vistos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.1]));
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
    pose: { mira: [0, 0.5, 2.5], distancia: 92, grados: -10, altura: 50 },
    solidos: solidos.map(conLuz),
  };
}
