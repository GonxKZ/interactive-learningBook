/**
 * El grafo al fondo y, delante, los dos arrays que lo guardan. De cada casilla del primero sale un hilo hasta el sitio del
 * segundo en el que empiezan los vecinos de ese vértice, y allí cae una marca. Los de uno son los que quedan entre su marca
 * y la siguiente. Cada arista es una caja, siempre la misma: cuando el grafo se guarda de otra manera, se la ve ir a su
 * casilla de la tabla o al vector de su vértice.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Arista = readonly [de: number, a: number];
const VERTICES = [0, 1, 2, 3, 4, 5] as const;
/** En el orden del array: primero las que salen del 0, después las del 1… */
const ARISTAS: readonly Arista[] = [
  [0, 1],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 4],
  [3, 0],
  [3, 4],
  [4, 5],
  [4, 2],
];
/** Las mismas, como llegan antes de repartirlas. Las de cada vértice vienen ya en el orden en que quedan. */
const LLEGADA: readonly Arista[] = [
  [4, 5],
  [0, 1],
  [3, 0],
  [1, 2],
  [0, 3],
  [4, 2],
  [1, 4],
  [3, 4],
  [0, 4],
];
const LA_1_5: Arista = [1, 5];
const LA_5_2: Arista = [5, 2];

const TODAS = [...VERTICES, VERTICES.length];
/** En qué casilla empiezan los de cada vértice: cuántas hay de los de antes. El último número es el total. */
const empiezan = (deQuien: readonly number[]): readonly number[] =>
  TODAS.map((v) => deQuien.filter((uno) => uno < v).length);
const INICIO = empiezan(ARISTAS.map(([de]) => de));
/** Cada arista, dada la vuelta: juntas las que llegan al 0, después las que llegan al 1… */
const POR_LLEGADA = ARISTAS.toSorted(([, una], [, otra]) => una - otra);
const CON_LA_1_5 = [...ARISTAS.slice(0, 5), LA_1_5, ...ARISTAS.slice(5)];
const CON_LA_5_2 = [...ARISTAS, LA_5_2];

/** Lo que se puede levantar para señalarlo, por el nombre de su sólido. */
type Cosa =
  | `${'vertice' | 'inicio' | 'vector' | 'fila' | 'columna'}-${number}`
  | `${'arista' | 'vecino' | 'cero'}-${number}-${number}`;
export interface Estado {
  /** Las del dibujo, y si están dadas la vuelta. */
  readonly flechas: readonly Arista[];
  readonly delReves: boolean;
  readonly guardado: 'dos-arrays' | 'tabla' | 'vectores';
  /** Lo que pone en el primer array. Vacío, es que todavía no está. */
  readonly inicio: readonly number[];
  /** Por dónde está partido el segundo: delante de cada una de estas casillas se deja un hueco. */
  readonly cortes: readonly number[];
  /** Las casillas del primero que han dejado caer su marca en el segundo. */
  readonly marcas: readonly number[];
  readonly vecinos: readonly (Arista | null)[];
  readonly porRepartir: readonly Arista[];
  /** Con ellos es una tabla. Sin ellos, de cada 1 se escribe su columna. */
  readonly ceros: boolean;
  /** Cómo va el vector del 1 cuando le llega una arista más. */
  readonly vectorDel1: 'lleno' | 'con-otro-trozo' | 'copiado' | 'liberado';
  readonly alzadas: readonly Cosa[];
}

const GUARDADO: Estado = {
  flechas: ARISTAS,
  delReves: false,
  guardado: 'dos-arrays',
  inicio: INICIO,
  cortes: INICIO,
  marcas: [],
  vecinos: ARISTAS,
  porRepartir: [],
  ceros: true,
  vectorDel1: 'lleno',
  alzadas: [],
};
export const REPOSO: Estado = { ...GUARDADO, marcas: TODAS };

const conEstas = (estado: Estado, marcas: readonly number[], ...alzadas: readonly Cosa[]): Estado => ({
  ...estado,
  marcas,
  alzadas,
});
const alzando = (estado: Estado, ...alzadas: readonly Cosa[]): Estado => ({ ...estado, alzadas });

const TABLA: Estado = { ...GUARDADO, guardado: 'tabla' };
const VECTORES: Estado = { ...GUARDADO, guardado: 'vectores' };
const POR_CONSTRUIR: Estado = {
  ...GUARDADO,
  inicio: TODAS.map(() => 0),
  cortes: [],
  vecinos: ARISTAS.map(() => null),
  porRepartir: LLEGADA,
};
const CUENTAS = TODAS.map((v) => ARISTAS.filter(([de]) => de === v - 1).length);
const SUMADO: Estado = { ...POR_CONSTRUIR, inicio: INICIO, cortes: INICIO };
const DEL_REVES: Estado = {
  ...GUARDADO,
  delReves: true,
  vecinos: POR_LLEGADA,
  inicio: empiezan(POR_LLEGADA.map(([, a]) => a)),
  cortes: empiezan(POR_LLEGADA.map(([, a]) => a)),
};
const PIDE_LA_1_5: Estado = { ...GUARDADO, flechas: [...ARISTAS, LA_1_5] };
const CON_HUECO: Estado = {
  ...PIDE_LA_1_5,
  vecinos: CON_LA_1_5.map((una) => (una === LA_1_5 ? null : una)),
};
const YA_CON_LA_1_5: Estado = { ...PIDE_LA_1_5, vecinos: CON_LA_1_5 };
const INICIO_CON_LA_1_5 = empiezan(CON_LA_1_5.map(([de]) => de));
const YA_CON_LA_5_2: Estado = {
  ...GUARDADO,
  flechas: CON_LA_5_2,
  vecinos: CON_LA_5_2,
  inicio: empiezan(CON_LA_5_2.map(([de]) => de)),
};
const CASILLAS = VERTICES.flatMap((de) => VERTICES.map((a): Arista => [de, a]));
const estaEn = (aristas: readonly (Arista | null)[], [de, a]: Arista): boolean =>
  aristas.some((una) => una?.[0] === de && una[1] === a);
const CEROS = CASILLAS.filter((una) => !estaEn(ARISTAS, una));

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'los-del-tres': [
    alzando(GUARDADO, 'vertice-3'),
    conEstas(GUARDADO, [3], 'inicio-3'),
    conEstas(GUARDADO, [3, 4], 'inicio-4'),
    conEstas(GUARDADO, [3, 4], 'vecino-3-0', 'arista-3-0'),
    conEstas(GUARDADO, [3, 4], 'vecino-3-4', 'arista-3-4'),
  ],
  'uno-sin-nadie': [
    alzando(GUARDADO, 'vertice-2', 'arista-1-2', 'arista-4-2'),
    conEstas(GUARDADO, [2], 'inicio-2'),
    conEstas(GUARDADO, [2, 3], 'inicio-3'),
  ],
  'el-ultimo': [
    alzando(GUARDADO, 'vertice-5'),
    conEstas(GUARDADO, [5], 'inicio-5'),
    conEstas(GUARDADO, [5, 6], 'inicio-6'),
    conEstas(YA_CON_LA_5_2, [5, 6], 'vecino-5-2', 'arista-5-2', 'inicio-6'),
  ],
  'estan-unidos': [
    alzando(GUARDADO, 'vertice-0', 'vertice-4'),
    conEstas(GUARDADO, [0, 1], 'inicio-0', 'inicio-1'),
    conEstas(GUARDADO, [0, 1], 'vecino-0-1', 'vecino-0-3'),
    conEstas(GUARDADO, [0, 1], 'vecino-0-4', 'arista-0-4'),
  ],
  'ida-y-vuelta': [
    alzando(GUARDADO, 'arista-0-3', 'arista-3-0'),
    conEstas(GUARDADO, [0, 1], 'vecino-0-3', 'arista-0-3'),
    conEstas(GUARDADO, [3, 4], 'vecino-3-0', 'arista-3-0'),
  ],
  'quien-llega': [
    alzando(GUARDADO, 'vertice-4', 'arista-0-4', 'arista-1-4', 'arista-3-4'),
    alzando(GUARDADO, 'vecino-0-4', 'vecino-1-4', 'vecino-3-4'),
    DEL_REVES,
    conEstas(DEL_REVES, [4, 5], 'vecino-0-4', 'vecino-1-4', 'vecino-3-4'),
  ],
  'de-quien-es': [
    alzando(GUARDADO, 'vecino-1-4'),
    conEstas(GUARDADO, [1, 2], 'inicio-1', 'inicio-2', 'vecino-1-4'),
    conEstas(GUARDADO, [1, 2], 'vertice-1', 'arista-1-4', 'vecino-1-4'),
  ],
  'anadir-una': [
    conEstas(PIDE_LA_1_5, [1, 2], 'arista-1-5'),
    conEstas(CON_HUECO, [1, 2], 'vecino-3-0', 'vecino-3-4', 'vecino-4-5', 'vecino-4-2'),
    conEstas(YA_CON_LA_1_5, [1, 2], 'arista-1-5', 'vecino-1-5'),
    conEstas(
      { ...YA_CON_LA_1_5, inicio: INICIO_CON_LA_1_5, cortes: INICIO_CON_LA_1_5 },
      [1, 2],
      'inicio-2',
      'inicio-3',
      'inicio-4',
      'inicio-5',
      'inicio-6',
    ),
  ],
  construir: [
    POR_CONSTRUIR,
    { ...POR_CONSTRUIR, inicio: CUENTAS },
    { ...SUMADO, marcas: TODAS },
    conEstas(
      {
        ...SUMADO,
        porRepartir: LLEGADA.slice(1),
        vecinos: ARISTAS.map((una) => (una[0] === 4 && una[1] === 5 ? una : null)),
      },
      [4],
      'inicio-4',
      'vecino-4-5',
      'arista-4-5',
    ),
    { ...GUARDADO, marcas: TODAS },
  ],
  'la-tabla': [
    TABLA,
    alzando(TABLA, 'fila-0', 'columna-4', 'vecino-0-4', 'arista-0-4'),
    alzando(TABLA, 'fila-3', 'vecino-3-0', 'cero-3-1', 'cero-3-2', 'cero-3-3', 'vecino-3-4', 'cero-3-5'),
    alzando({ ...TABLA, flechas: [...ARISTAS, LA_1_5] }, 'fila-1', 'columna-5', 'vecino-1-5', 'arista-1-5'),
  ],
  'sin-los-ceros': [
    alzando(TABLA, ...CEROS.map(([de, a]): Cosa => `cero-${de}-${a}`)),
    { ...TABLA, ceros: false },
    { ...GUARDADO, inicio: [], cortes: [] },
    { ...GUARDADO, marcas: TODAS },
  ],
  'un-vector-por-vertice': [
    VECTORES,
    alzando(VECTORES, 'vector-2', 'vector-5'),
    alzando(
      { ...VECTORES, flechas: [...ARISTAS, LA_1_5], vectorDel1: 'con-otro-trozo' },
      'vector-1',
      'arista-1-5',
    ),
    alzando(
      { ...VECTORES, flechas: [...ARISTAS, LA_1_5], vectorDel1: 'copiado' },
      'vecino-1-5',
      'arista-1-5',
    ),
    { ...VECTORES, flechas: [...ARISTAS, LA_1_5], vectorDel1: 'liberado' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** La loseta de cada casilla. Donde no hay nada encima, se ve que está libre. */
const LOSETA = 0.15;
/** Lo que se levanta aquello de lo que se habla. */
const ALZA = 0.7;
/** En la tabla las filas van pegadas: las cajas son más bajas y se levantan menos, para no tapar el número de detrás. */
const EN_LA_TABLA = { alto: 0.55, alza: 0.25 } as const;
const RADIO = 1.5;
const Z = {
  atras: -12.4,
  delante: -6.2,
  inicio: 1.4,
  vecinos: 7.6,
  cualDetras: -3.1,
  cualDelante: 2.7,
  llegada: 13,
} as const;
const CASILLA = 2.3;
const HUECO = 1.2;
const PAPEL_DE_ARISTA: V3 = [2.1, 0.8, 2.3];
/**
 * En papel van los vértices a los que se llega, y en este gris, lo que se sabe de los vértices de los que se sale. Con un metal
 * cada casilla sería de un color, según le diera la luz. El tono es lo que hay que oscurecer el óxido para que no se confunda
 * con el papel.
 */
const DE_DONDE_SALE = 'oxido';
const GRIS = { suyo: -0.7, deMas: -0.85 } as const;

const alza = ({ alzadas }: Estado, cosa: Cosa): 0 | 1 => (alzadas.includes(cosa) ? 1 : 0);
const seLlama = ([de, a]: Arista): `${number}-${number}` => `${de}-${a}`;

/** Tres al fondo y tres delante. Así no se cruza ninguna arista. */
const enX = (v: number): number => ((v % 3) - 1) * 8.6;
const enZ = (v: number): number => (v < 3 ? Z.atras : Z.delante);

/** De un vértice a otro, por el borde de los dos. Dada la vuelta, la punta está donde nacía. */
function unaFlecha(estado: Estado, una: Arista): readonly Solido[] {
  const [de, a] = una;
  const [dx, dz] = [enX(a) - enX(de), enZ(a) - enZ(de)];
  const largo = Math.hypot(dx, dz);
  const [ux, uz] = [dx / largo, dz / largo];
  // Entre el 0 y el 3 hay una en cada sentido, y van cada una por su lado.
  const aUnLado = estaEn(estado.flechas, [a, de]) ? 0.5 : 0;
  const junto = (v: number, corre: number): V3 => [
    enX(v) + ux * corre - uz * aUnLado,
    SUELO + 0.45 + ALZA * alza(estado, `vertice-${v}`),
    enZ(v) + uz * corre + ux * aUnLado,
  ];
  const [cola, punta] = [RADIO + 0.05, RADIO + 0.25];
  const luz = alza(estado, `arista-${de}-${a}`);
  return flecha(
    `arista-${seLlama(una)}`,
    'dibujo',
    estado.delReves ? junto(a, -cola) : junto(de, cola),
    estado.delReves ? junto(de, punta) : junto(a, -punta),
    { arco: luz === 1 ? 1.5 : una === LA_1_5 ? 0.9 : 0.3, radio: luz === 1 ? 0.2 : 0.13 },
    { luz, aparte: [0, 0.4, 0], turno: 0.4 },
  );
}

const dibujo = (estado: Estado): readonly Solido[] => [
  caja('suelo-del-grafo', 'dibujo', [0, 0, (Z.atras + Z.delante) / 2], [21.8, SUELO, 10.8], 'carton'),
  ...VERTICES.map((v): Solido => {
    const luz = alza(estado, `vertice-${v}`);
    return {
      id: `vertice-${String(v)}`,
      pieza: `dibujo/v${String(v)}`,
      forma: 'cilindro',
      en: [enX(v), SUELO + ALZA * luz, enZ(v)],
      mide: [2 * RADIO, 0.7, 2 * RADIO],
      material: 'papel',
      luz,
      impresos: [letra(String(v), 2.3)],
      aparte: [0, 0.8, 0],
      turno: 0.4,
    };
  }),
  ...estado.flechas.flatMap((una) => unaFlecha(estado, una)),
];

/** Una tarjeta sobre la mesa, con el número de una casilla. */
const cual = (id: string, pieza: string | null, n: number, en: V3, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [2, 0.2, 2], 'papel', { impresos: [letra(String(n), 1.8)], ...mas });

const rotulo = (id: string, texto: string, en: V3, ancho: number): Solido =>
  caja(`rotulo-${id}`, null, en, [ancho, 0.25, 2], 'papel', {
    impresos: [letra(texto, 1.45, [0, 0], { letra: 'interfaz' })],
  });

const enInicio = (i: number): number => -7 + i * 3.25;

/** Una casilla por vértice, y otra. El número de cada una va detrás, del lado del grafo, y se levanta con ella. */
function inicio(estado: Estado): readonly Solido[] {
  if (estado.inicio.length === 0) return [];
  const comun = { aparte: [0, 1.4, 0], turno: 0.2 } as const;
  return [
    caja('suelo-de-inicio', 'inicio', [enInicio(3), 0, Z.inicio], [23.1, SUELO, 3.1], 'carton'),
    ...estado.inicio.map((empieza, i) => {
      const luz = alza(estado, `inicio-${i}`);
      const deMas = i === VERTICES.length;
      return caja(
        `inicio-${String(i)}`,
        deMas ? 'inicio/total' : 'inicio/empieza',
        [enInicio(i), SUELO + ALZA * luz, Z.inicio],
        [2.8, 0.8, 2.3],
        DE_DONDE_SALE,
        {
          ...comun,
          ...(!deMas && { ejemplar: String(i) }),
          luz,
          tono: deMas ? GRIS.deMas : GRIS.suyo,
          impresos: [letra(String(empieza), 1.9)],
        },
      );
    }),
    ...estado.inicio.map((_, i) =>
      cual(
        `cual-inicio-${String(i)}`,
        'inicio',
        i,
        [enInicio(i), ALZA * alza(estado, `inicio-${i}`), Z.inicio + Z.cualDetras],
        comun,
      ),
    ),
    rotulo('inicio', 'inicio', [-11.5, 0, Z.inicio], 5.4),
  ];
}

/** Lo que ocupa el segundo array en el papel. Si crece, crece hacia la derecha. */
const IZQUIERDA = -13.35;
/** El borde izquierdo de una de sus casillas. */
const bordeDe = (k: number, { cortes }: Pick<Estado, 'cortes'>): number =>
  IZQUIERDA + k * CASILLA + Math.max(1, new Set(cortes.filter((corte) => corte <= k)).size) * HUECO;
const enVecinos = (k: number, estado: Estado): number => bordeDe(k, estado) + CASILLA / 2;

function vecinos(estado: Estado): readonly Solido[] {
  const cuantas = estado.vecinos.length;
  const derecha = bordeDe(cuantas, estado) + (estado.cortes.includes(cuantas) ? 0 : HUECO);
  return [
    caja(
      'suelo-de-vecinos',
      'vecinos',
      [(IZQUIERDA + derecha) / 2, 0, Z.vecinos],
      [derecha - IZQUIERDA + 0.8, SUELO, 3.1],
      'carton',
    ),
    ...estado.vecinos.flatMap((_, k) => [
      caja(
        `hueco-${String(k)}`,
        'vecinos',
        [enVecinos(k, estado), SUELO, Z.vecinos],
        [PAPEL_DE_ARISTA[0], LOSETA, PAPEL_DE_ARISTA[2]],
        'papel',
        { tono: -0.35 },
      ),
      cual(`cual-vecino-${String(k)}`, 'vecinos', k, [enVecinos(k, estado), 0, Z.vecinos + Z.cualDelante]),
    ]),
    ...(estado.porRepartir.length > 0
      ? []
      : [rotulo('vecinos', 'vecinos', [0, 0, Z.vecinos + Z.cualDelante + 2.3], 7)]),
  ];
}

/** El hilo de cada casilla y su marca, que va por él hasta el hueco. Sin preguntar, está guardada en la casilla. */
const marcas = (estado: Estado): readonly Solido[] =>
  estado.inicio.flatMap((empieza, i) => {
    const caida = estado.marcas.includes(i);
    const sube = SUELO + ALZA * alza(estado, `inicio-${i}`);
    // Si dos caen en el mismo hueco, una al lado de otra.
    const juntas = estado.inicio.flatMap((otro, suya) => (otro === empieza ? [suya] : []));
    const alli = bordeDe(empieza, estado) - HUECO / 2 + (juntas.indexOf(i) - (juntas.length - 1) / 2) * 0.5;
    const comun = { pieza: 'marca', ejemplar: String(i), material: 'cobre' as const };
    return [
      {
        ...comun,
        id: `hilo-${String(i)}`,
        forma: 'hilo' as const,
        en: [enInicio(i), sube + 0.2, Z.inicio + 1.15] as const,
        hasta: caida
          ? ([alli, SUELO + 1.2, Z.vecinos - 1.4] as const)
          : ([enInicio(i), sube + 0.2, Z.inicio + 1.17] as const),
        radio: caida ? 0.12 : 0.01,
        arco: caida ? 0.4 : 0,
      },
      {
        ...comun,
        id: `marca-${String(i)}`,
        forma: 'caja' as const,
        en: caida ? ([alli, SUELO, Z.vecinos] as const) : ([enInicio(i), sube + 0.1, Z.inicio] as const),
        mide: caida ? ([0.3, 1.7, 2.9] as const) : ([0.3, 0.5, 1.6] as const),
      },
    ];
  });

/** Las que han llegado y no tienen sitio. De cada una, de dónde sale y, a su derecha, adónde va. */
const enLlegada = (i: number): number => (i - (LLEGADA.length - 1) / 2) * 3.1;
const deDondeSalen = ({ porRepartir }: Estado): readonly Solido[] =>
  LLEGADA.flatMap((una, i) =>
    estaEn(porRepartir, una)
      ? [
          caja(
            `sale-${seLlama(una)}`,
            'vecinos/arista',
            [enLlegada(i) - 0.7, 0, Z.llegada],
            [1.34, 0.8, 2.1],
            DE_DONDE_SALE,
            { ejemplar: `la de ${seLlama(una)}`, tono: GRIS.suyo, impresos: [letra(String(una[0]), 1.6)] },
          ),
        ]
      : [],
  );

const enColumna = (a: number): number => 1.2 + (a - 2.5) * 2.1;
const enFilaDe = (de: number): number => 1.9 + de * 2.1;
const CELDA = 1.95;

/** Una fila por vértice del que se sale y una columna por vértice al que se llega. */
function tabla(estado: Estado): readonly Solido[] {
  // Llegan tan arriba como los unos, para que los de la primera fila no tapen el número de su columna.
  const cabecera = (
    id: `fila-${number}` | `columna-${number}`,
    n: number,
    [x, z]: readonly [number, number],
  ) => {
    const luz = alza(estado, id);
    const deFila = id.startsWith('fila');
    return caja(
      id,
      'tabla',
      [x, EN_LA_TABLA.alza * luz, z],
      [CELDA, SUELO + EN_LA_TABLA.alto, CELDA],
      deFila ? DE_DONDE_SALE : 'papel',
      { luz, tono: deFila ? GRIS.suyo : 0, impresos: [letra(String(n), 1.6)] },
    );
  };
  return [
    caja('suelo-de-la-tabla', 'tabla', [enColumna(2.5), 0, enFilaDe(2.5)], [13, SUELO, 13], 'carton'),
    ...VERTICES.flatMap((v) => [
      cabecera(`columna-${v}`, v, [enColumna(v), enFilaDe(-1.1)]),
      cabecera(`fila-${v}`, v, [enColumna(-1.2), enFilaDe(v)]),
    ]),
    ...(estado.ceros ? CASILLAS.filter((una) => !estaEn(estado.flechas, una)) : []).map((una) => {
      const luz = alza(estado, `cero-${seLlama(una)}`);
      const [de, a] = una;
      return caja(
        `cero-${seLlama(una)}`,
        'tabla',
        [enColumna(a), SUELO + EN_LA_TABLA.alza * luz, enFilaDe(de)],
        [CELDA, 0.25, CELDA],
        'papel',
        { luz, tono: -0.35, impresos: [letra('0', 1.6)] },
      );
    }),
    rotulo('llega', 'llega a', [enColumna(-1.2) - 4.6, 0, enFilaDe(-1.1)], 6.6),
    rotulo('sale', 'sale de', [enColumna(-1.2) - 4.6, 0, enFilaDe(0)], 6.6),
  ];
}

/** El trozo de memoria de cada vector: dónde está y cuántos vecinos caben. El del 1 se muda a otro más grande. */
interface Trozo {
  readonly id: string;
  readonly de: number;
  readonly caben: number;
  readonly en: readonly [x: number, z: number];
}
const TROZOS = {
  del0: { id: 'trozo-0', de: 0, caben: 4, en: [-9.3, 11.4] },
  del1: { id: 'trozo-1', de: 1, caben: 2, en: [-5.6, 6.6] },
  otroDel1: { id: 'trozo-1-nuevo', de: 1, caben: 4, en: [1.5, 11.4] },
  del3: { id: 'trozo-3', de: 3, caben: 2, en: [3.4, 6.6] },
  del4: { id: 'trozo-4', de: 4, caben: 2, en: [10.4, 9.4] },
} as const satisfies Record<string, Trozo>;
const seHaCopiado = ({ vectorDel1 }: Estado): boolean =>
  vectorDel1 === 'copiado' || vectorDel1 === 'liberado';
const losQueHay = (estado: Estado): readonly Trozo[] => [
  TROZOS.del0,
  ...(estado.vectorDel1 === 'liberado' ? [] : [TROZOS.del1]),
  ...(estado.vectorDel1 === 'lleno' ? [] : [TROZOS.otroDel1]),
  TROZOS.del3,
  TROZOS.del4,
];
const elDe = (v: number, estado: Estado): Trozo | undefined =>
  v === 1 && seHaCopiado(estado) ? TROZOS.otroDel1 : losQueHay(estado).find(({ de }) => de === v);
const enElTrozo = ({ caben, en: [x, z] }: Trozo, cual: number, alto: number): V3 => [
  x + (cual - (caben - 1) / 2) * CASILLA,
  alto,
  z,
];
/** Las aristas que ya tiene cada vector. La que se está añadiendo no está hasta que hay dónde ponerla. */
const susAristas = (v: number, estado: Estado): readonly Arista[] =>
  (seHaCopiado(estado) ? CON_LA_1_5 : ARISTAS).filter(([de]) => de === v);

function vectores(estado: Estado): readonly Solido[] {
  return [
    ...VERTICES.flatMap((v) => {
      const luz = alza(estado, `vector-${v}`);
      const suyo = elDe(v, estado);
      const [x, alto] = [enInicio(v), SUELO + ALZA * luz];
      return [
        caja(`vector-${String(v)}`, 'vectores', [x, alto, Z.inicio], [3.05, 0.8, 2.3], DE_DONDE_SALE, {
          luz,
          tono: GRIS.suyo,
          impresos: [letra(`${String(susAristas(v, estado).length)}/${String(suyo?.caben ?? 0)}`, 1.45)],
        }),
        cual(`cual-vector-${String(v)}`, 'vectores', v, [x, ALZA * luz, Z.inicio + Z.cualDetras]),
        ...(suyo === undefined
          ? []
          : flecha(
              `apunta-${String(v)}`,
              'vectores',
              [x, alto + 0.3, Z.inicio + 1.15],
              [enElTrozo(suyo, 0, 0)[0], SUELO + 0.3, suyo.en[1] - 1.5],
              { arco: 0.8, radio: 0.12 },
              { luz: 0 },
            )),
      ];
    }),
    ...losQueHay(estado).flatMap((uno) => [
      caja(uno.id, 'vectores', [uno.en[0], 0, uno.en[1]], [uno.caben * CASILLA + 0.3, SUELO, 2.8], 'carton'),
      ...Array.from({ length: uno.caben }, (_, i) =>
        caja(
          `${uno.id}/${String(i)}`,
          'vectores',
          enElTrozo(uno, i, SUELO),
          [PAPEL_DE_ARISTA[0], LOSETA, PAPEL_DE_ARISTA[2]],
          'papel',
          { tono: -0.35 },
        ),
      ),
    ]),
  ];
}

/** Dónde está la caja de cada arista, cuánto mide y qué lleva escrito. */
function lasAristas(estado: Estado): readonly Solido[] {
  const { guardado, vecinos: casillas, porRepartir, flechas, ceros, delReves } = estado;
  const poner = (una: Arista, [x, y, z]: V3, mide: V3, dice: string): Solido => {
    const luz = alza(estado, `vecino-${seLlama(una)}`);
    const sube = (guardado === 'tabla' ? EN_LA_TABLA.alza : ALZA) * luz;
    return caja(`vecino-${seLlama(una)}`, 'vecinos/arista', [x, y + sube, z], mide, 'papel', {
      ejemplar: seLlama(una),
      luz,
      impresos: [letra(dice, 1.9)],
      aparte: [0, 1.4, 0],
      turno: 0,
    });
  };
  if (guardado === 'tabla')
    return flechas.map((una) => {
      const [de, a] = una;
      return poner(
        una,
        [enColumna(a), SUELO, enFilaDe(de)],
        [CELDA, EN_LA_TABLA.alto, CELDA],
        ceros ? '1' : String(a),
      );
    });
  if (guardado === 'vectores')
    return losQueHay(estado).flatMap((trozo) =>
      elDe(trozo.de, estado) === trozo
        ? susAristas(trozo.de, estado).map((una, i) =>
            poner(una, enElTrozo(trozo, i, SUELO + LOSETA), PAPEL_DE_ARISTA, String(una[1])),
          )
        : [],
    );
  return [
    ...casillas.flatMap((una, k) =>
      una === null
        ? []
        : [
            poner(
              una,
              [enVecinos(k, estado), SUELO + LOSETA, Z.vecinos],
              PAPEL_DE_ARISTA,
              String(una[delReves ? 0 : 1]),
            ),
          ],
    ),
    ...LLEGADA.flatMap((una, i) =>
      estaEn(porRepartir, una)
        ? [poner(una, [enLlegada(i) + 0.7, 0, Z.llegada], [1.34, 0.8, 2.1], String(una[1]))]
        : [],
    ),
  ];
}

const dosArrays = (estado: Estado): readonly Solido[] => [
  ...inicio(estado),
  ...vecinos(estado),
  ...marcas(estado),
  ...deDondeSalen(estado),
];
const COMO = { 'dos-arrays': dosArrays, tabla, vectores } as const;

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...dibujo(estado),
  ...COMO[estado.guardado](estado),
  ...lasAristas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
