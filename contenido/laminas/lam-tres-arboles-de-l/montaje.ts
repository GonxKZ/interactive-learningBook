/**
 * La misma cuenta en tres bandejas, con la memoria puesta de pie.
 *
 * Cada bloque son 8 bytes y tiene siempre el mismo tamaño, así que se ve quién gasta más. Un nodo es un montón de
 * bloques con una tarjeta encima que dice qué es. En las dos primeras bandejas los nodos forman un árbol y se llega a
 * ellos por hilos, que son direcciones. En la tercera están en fila, y el único hilo de cada signo va al sitio de su
 * lado izquierdo. Delante de la fila está el otro array, el de los resultados.
 *
 * Un byte es la octava parte de un bloque, también en el signo y en la marca.
 *
 * Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { verTodo } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: string | null;
  /** Paso del recorrido en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: null, paso: null };

export const estadoDelPaso = ((recorrido, paso) => {
  const cual = suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  );
  return { recorrido: cual, paso: suNumero(pasosDe(lamina, cual), paso) };
}) satisfies EstadoDelPaso<Estado>;

/** Los nodos en el orden del array: los dos lados de un signo van siempre antes que él. */
export interface Nodo {
  readonly dice: string;
  /** El sitio del lado izquierdo. El derecho es el de justo antes. Los números no tienen. */
  readonly izquierda?: number;
  readonly vale: number;
}
export const NODOS: readonly Nodo[] = [
  { dice: '1', vale: 1 },
  { dice: '2', vale: 2 },
  { dice: '+', izquierda: 0, vale: 3 },
  { dice: '3', vale: 3 },
  { dice: '4', vale: 4 },
  { dice: '−', izquierda: 3, vale: -1 },
  { dice: '*', izquierda: 2, vale: -3 },
];
const RAIZ = NODOS.length - 1;

/** Un trozo de un nodo, en bytes. */
export interface Trozo {
  readonly id: string;
  readonly bytes: number;
  readonly material: Material;
  readonly tono?: number;
  readonly pieza?: string;
}
type Palabra = readonly Trozo[];

const DIRECCION = { bytes: 8, material: 'cobre' } as const;
const SIGNO: Palabra = [
  { id: 'signo', bytes: 1, material: 'laca' },
  { id: 'relleno', bytes: 7, material: 'vidrio' },
];
const VALOR: Trozo = { id: 'valor', bytes: 8, material: 'laca', tono: 0.25 };
const LADOS: readonly Palabra[] = [
  [{ ...DIRECCION, id: 'izquierda' }],
  [{ ...DIRECCION, id: 'derecha', tono: 0.3 }],
];
const TABLA: Palabra = [{ id: 'tabla', bytes: 8, material: 'oro' }];
const MARCA: Palabra = [
  { id: 'marca', bytes: 1, material: 'oro', pieza: 'variante/marca' },
  { id: 'cola', bytes: 7, material: 'vidrio' },
];
const SIN_USAR: Trozo = { id: 'hueco', bytes: 8, material: 'vidrio', pieza: 'variante/hueco' };

const esSigno = ({ izquierda }: Nodo): boolean => izquierda !== undefined;

/** Lo que ocupa cada nodo, de los primeros bytes a los últimos, que son los de abajo. */
export const conObjetos = (nodo: Nodo): readonly Palabra[] =>
  esSigno(nodo) ? [TABLA, SIGNO, ...LADOS] : [TABLA, [VALOR]];

export const conVariante = (nodo: Nodo): readonly Palabra[] =>
  esSigno(nodo)
    ? [SIGNO, ...LADOS, MARCA]
    : [
        [VALOR],
        [SIN_USAR],
        [{ ...SIN_USAR, id: 'hueco-2' }],
        MARCA.map((trozo) => (trozo.id === 'cola' ? { ...trozo, pieza: 'variante/hueco' } : trozo)),
      ];

export const enElArray = (nodo: Nodo): readonly Palabra[] => [
  [
    { id: 'clase', bytes: 1, material: 'oro' },
    { id: 'relleno', bytes: 3, material: 'vidrio' },
    { id: 'cual', bytes: 4, material: esSigno(nodo) ? 'cobre' : 'vidrio' },
  ],
  [esSigno(nodo) ? { ...VALOR, material: 'vidrio' } : VALOR],
];

const BLOQUE = { lado: 2.8, alto: 0.9, junta: 0.08 } as const;
const BASE = 0.4;
const TARJETA = 0.18;
/** Entre un número y el siguiente, y entre un escalón del árbol y el de debajo. */
const PASO = 3.7;
const ESCALON = 4.6;

/** Dónde cae cada nodo del árbol, contado desde el centro de su bandeja. */
const EN_EL_ARBOL: readonly (readonly [x: number, z: number])[] = [
  [-1.5 * PASO, ESCALON],
  [-0.5 * PASO, ESCALON],
  [-PASO, 0],
  [0.5 * PASO, ESCALON],
  [1.5 * PASO, ESCALON],
  [PASO, 0],
  [0, -ESCALON],
];
const enLaFila = (sitio: number): readonly [x: number, z: number] => [(sitio - RAIZ / 2) * BLOQUE.lado, -2.4];

const CENTROS = { objetos: -21.5, variante: -3.5, array: 17.5 } as const;
type Manera = keyof typeof CENTROS;
const MANERAS = ['objetos', 'variante', 'array'] as const;

const PIEZAS_DEL_ARRAY = new Map([
  [0, 'array/numero'],
  [2, 'array/signo'],
  [RAIZ, 'array/raiz'],
]);

function piezaDe(manera: Manera, sitio: number): string {
  if (manera === 'array') return PIEZAS_DEL_ARRAY.get(sitio) ?? 'array';
  if (manera === 'variante') return 'variante/nodo';
  return NODOS[sitio]?.izquierda === undefined ? 'objetos/numero' : 'objetos/signo';
}

const palabrasDe = { objetos: conObjetos, variante: conVariante, array: enElArray };

const sitioDe = (manera: Manera, cual: number): readonly [x: number, z: number] => {
  const [x, z] = manera === 'array' ? enLaFila(cual) : (EN_EL_ARBOL[cual] ?? [0, 0]);
  return [CENTROS[manera] + x, z];
};

/** El montón de bloques de un nodo, con su tarjeta. */
function monton(manera: Manera, nodo: Nodo, cual: number): readonly Solido[] {
  const palabras = palabrasDe[manera](nodo);
  const [x, z] = sitioDe(manera, cual);
  const alto = palabras.length * BLOQUE.alto;
  const ancho = BLOQUE.lado - (manera === 'array' ? BLOQUE.junta : 0);
  const pieza = piezaDe(manera, cual);
  const turno = 0.2 + cual * 0.05;
  const bloques = palabras.flatMap((palabra, fila) => {
    let hecho = 0;
    return palabra.map((trozo): Solido => {
      const largo = (ancho * trozo.bytes) / 8;
      const desde = x - ancho / 2 + hecho + largo / 2;
      hecho += largo;
      return {
        id: `${manera}-${cual}-${fila}-${trozo.id}`,
        pieza: trozo.pieza ?? pieza,
        forma: 'caja',
        en: [desde, BASE + alto - (fila + 1) * BLOQUE.alto, z],
        mide: [largo - BLOQUE.junta / 2, BLOQUE.alto - BLOQUE.junta, ancho],
        material: trozo.material,
        ...(trozo.tono === undefined ? {} : { tono: trozo.tono }),
        aparte: [0, 0.7 * (palabras.length - fila), 0],
        turno,
      };
    });
  });
  return [
    ...bloques,
    {
      id: `${manera}-${cual}-tarjeta`,
      pieza,
      forma: 'caja',
      en: [x, BASE + alto, z],
      mide: [ancho - 0.5, TARJETA, ancho - 0.5],
      material: 'papel',
      tono: 0.45,
      aparte: [0, 0.7 * (palabras.length + 1), 0],
      turno,
      impresos: [{ texto: nodo.dice, en: [0, 0], cuerpo: 1.9, letra: 'codigo' }],
    },
  ];
}

/** Por dónde sale o llega un hilo: por delante o por detrás del montón, a la altura que se diga. */
const alBorde = (manera: Manera, cual: number, delante: boolean, y: number): V3 => {
  const [x, z] = sitioDe(manera, cual);
  return [x, BASE + y, z + ((delante ? 1 : -1) * BLOQUE.lado) / 2];
};

const hilosDelArbol = (manera: 'objetos' | 'variante'): readonly Solido[] =>
  NODOS.flatMap(({ izquierda }, cual) =>
    izquierda === undefined
      ? []
      : [izquierda, cual - 1].map((lado, orden): Solido => ({
          id: `${manera}-hilo-${cual}-${lado}`,
          pieza: piezaDe(manera, cual),
          forma: 'hilo',
          en: alBorde(manera, cual, true, (manera === 'objetos' ? 1.5 - orden : 2.5 - orden) * BLOQUE.alto),
          hasta: alBorde(manera, lado, false, BLOQUE.alto),
          radio: 0.11,
          arco: 0.5,
          material: 'cobre',
          turno: 0.6,
        })),
  );

/** En el array los hilos saltan por encima, del signo a su lado izquierdo. */
const hilosDelArray: readonly Solido[] = NODOS.flatMap(({ izquierda }, cual): readonly Solido[] => {
  if (izquierda === undefined) return [];
  const y = BASE + 2 * BLOQUE.alto;
  const [desde, z] = sitioDe('array', cual);
  const [hasta] = sitioDe('array', izquierda);
  const atras = z - BLOQUE.lado / 2 + 0.25;
  return [
    {
      id: `array-hilo-${cual}`,
      pieza: piezaDe('array', cual),
      forma: 'hilo',
      en: [desde - 0.3, y, atras],
      hasta: [hasta + 0.3, y, atras],
      radio: 0.11,
      arco: 0.6 * (cual - izquierda),
      material: 'cobre',
      turno: 0.6,
    },
  ];
});

/** La tabla de los signos está detrás y a un lado, donde no la tapa ningún montón, y los tres la señalan. */
const EN_LA_TABLA: V3 = [CENTROS.objetos - 9.2, BASE, -ESCALON - 0.6];
const LA_TABLA: readonly Solido[] = [
  {
    id: 'tabla-de-binaria',
    pieza: 'objetos/tabla',
    forma: 'caja',
    en: EN_LA_TABLA,
    mide: [4.6, 0.5, 2.4],
    material: 'oro',
    tono: -0.1,
    turno: 0.1,
    impresos: [{ texto: 'evalua', en: [0, 0], cuerpo: 1.05, letra: 'codigo' }],
  },
  ...NODOS.flatMap((nodo, cual): readonly Solido[] => {
    if (!esSigno(nodo)) return [];
    const [x, z] = sitioDe('objetos', cual);
    return [
      {
        id: `hilo-a-la-tabla-${cual}`,
        pieza: 'objetos/tabla',
        forma: 'hilo',
        en: [x - BLOQUE.lado / 2, BASE + 3.5 * BLOQUE.alto, z - 0.6],
        // Llegan al canto de la derecha, y no pisan la palabra.
        hasta: [
          EN_LA_TABLA[0] + 2.3,
          BASE + 0.3,
          EN_LA_TABLA[2] + (cual === RAIZ ? -0.7 : cual === 5 ? 0 : 0.7),
        ],
        radio: 0.08,
        arco: 1,
        material: 'oro',
        turno: 0.6,
      },
    ];
  }),
];

const BANDEJAS: readonly Solido[] = (
  [
    ['objetos', 19.7, '160 bytes'],
    ['variante', 15.6, '224 bytes'],
    ['array', 21.2, '112 bytes'],
  ] as const
).map(([manera, ancho, texto], lugar) => ({
  id: `bandeja-${manera}`,
  pieza: manera,
  forma: 'caja',
  en: [CENTROS[manera] - (manera === 'objetos' ? 1.85 : 0), 0, 0.9],
  mide: [ancho, BASE, 16],
  material: 'carton',
  tono: lugar % 2 === 0 ? 0.35 : 0.2,
  turno: 0,
  impresos: [{ texto, en: [manera === 'objetos' ? 1.85 : 0, 6.7], cuerpo: 1.5, letra: 'interfaz' }],
}));

/** Cuántos resultados hay ya apuntados en cada paso de la segunda historia. */
const APUNTADOS = [2, 3, 6, 7];
export const apuntados = ({ recorrido, paso }: Estado): number =>
  (recorrido === 'de-izquierda-a-derecha' && paso !== null ? APUNTADOS[paso] : undefined) ?? NODOS.length;

/** Los resultados, uno delante de cada nodo. El que falta por calcular es un hueco. */
const resultados = (hay: number): readonly Solido[] =>
  NODOS.map(({ vale }, cual): Solido => {
    const [x] = sitioDe('array', cual);
    const hecho = cual < hay;
    return {
      id: `resultado-${cual}`,
      pieza: 'array/resultados',
      forma: 'caja',
      en: [x, BASE, 3.2],
      mide: [BLOQUE.lado - BLOQUE.junta, hecho ? BLOQUE.alto : 0.2, BLOQUE.lado],
      material: hecho ? 'laca' : 'vidrio',
      tono: hecho ? 0.45 : 0,
      aparte: [0, 0.5, 1],
      turno: 0.5,
      impresos: hecho
        ? [{ texto: String(vale).replace('-', '−'), en: [0, 0], cuerpo: 1.7, letra: 'codigo' }]
        : [],
    };
  });

/** Lo que se enciende en cada paso, además de la pieza de la que se habla: el principio de los nombres. */
const LUCES = new Map<string, readonly (readonly string[])[]>([
  [
    'de-llamada-en-llamada',
    [
      ['objetos-2-', 'objetos-hilo-2-'],
      ['objetos-0-', 'objetos-1-', 'objetos-hilo-2-'],
      ['tabla-de-binaria', 'hilo-a-la-tabla-2'],
    ],
  ],
  [
    'de-izquierda-a-derecha',
    [
      ['array-0-', 'array-1-', 'resultado-0', 'resultado-1'],
      ['array-2-', 'array-hilo-2', 'resultado-0', 'resultado-1', 'resultado-2'],
      ['array-3-', 'array-4-', 'array-5-', 'resultado-3', 'resultado-4', 'resultado-5'],
      ['array-6-', 'array-hilo-6', 'resultado-2', 'resultado-5', 'resultado-6'],
    ],
  ],
]);

function solidosDe(estado: Estado): readonly Solido[] {
  const { recorrido, paso } = estado;
  const encendidos = (paso === null ? undefined : LUCES.get(recorrido ?? '')?.[paso]) ?? [];
  const solidos: readonly Solido[] = [
    ...BANDEJAS,
    ...LA_TABLA,
    ...MANERAS.flatMap((manera) => NODOS.flatMap((nodo, cual) => monton(manera, nodo, cual))),
    ...hilosDelArbol('objetos'),
    ...hilosDelArbol('variante'),
    ...hilosDelArray,
    ...resultados(apuntados(estado)),
  ];
  return solidos.map((solido) =>
    encendidos.some((principio) => solido.id.startsWith(principio)) ? { ...solido, luz: 0.8 } : solido,
  );
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: 0, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
