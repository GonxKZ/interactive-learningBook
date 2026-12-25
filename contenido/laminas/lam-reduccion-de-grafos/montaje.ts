/**
 * Un nodo es una caja, y escribir encima es ponerle otra tapa. La raíz ha tenido tres, `cuadrado`, `x * x` y 49, y la
 * suma, dos. Van en escalera, para que se siga leyendo lo que ponía antes. De cada `x` sale un cable, y los dos llegan a
 * la misma caja, así que cuando se le pone la tapa del 7 lo encuentran los dos.
 *
 * En reposo están todas las tapas. En el recorrido, cada una llega en su paso. A la derecha hay otro caso, el de la
 * indirección, que no cambia.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const [TRES, CUATRO] = [3, 4];
const SIETE = TRES + CUATRO;
/** Los del otro caso. */
const [OCHO, CINCO] = [8, 5];

const RECORRIDOS = {
  'tres-pasos': ['raiz', 'multiplicacion', 'suma', 'siete', 'raiz'],
} as const;
type Tocada = (typeof RECORRIDOS)['tres-pasos'][number];

/** Hasta dónde se ha reescrito el grafo. */
type Momento = 'pedida' | 'aplicada' | 'sumando' | 'sumada' | 'multiplicada';
export interface Estado {
  /** En reposo se ve la historia entera. */
  readonly momento: Momento | 'todo';
  readonly toca: Tocada | null;
}
const MOMENTOS = ['pedida', 'aplicada', 'sumando', 'sumada', 'multiplicada'] as const;
export const REPOSO: Estado = { momento: 'todo', toca: null };
export const estadoDelPaso = ((nombre, paso) => ({
  momento: suPaso(MOMENTOS, paso),
  toca: suPaso(RECORRIDOS[suRecorrido(RECORRIDOS, nombre)], paso),
})) satisfies EstadoDelPaso<Estado>;
/** Si ya ha llegado ese momento. En reposo han llegado todos. */
const ya = (cual: Momento, { momento }: Estado): boolean =>
  momento === 'todo' || MOMENTOS.indexOf(momento) >= MOMENTOS.indexOf(cual);

/* ---- La mesa ---- */

const SUELO = 0.5;
/** El grafo, a la izquierda, y el otro caso, a la derecha. */
const EN_X = { grafo: -8.6, caso: 9.6 } as const;
/** El fondo de un escalón, que es donde cabe la letra de una tapa. */
const ESCALON = 2.7;
const BASE = 0.8;
const TAPA = 0.9;
/** Lo que se separa una tapa de la de debajo al despiezarla. */
const SUBE = 1.3;
/** Donde empieza la caja de detrás y la de delante, por su borde de delante. */
const BORDE = { detras: -0.8, delante: 9.2 } as const;

interface Nodo {
  readonly x: number;
  /** El borde de delante, que es el del primer escalón. */
  readonly borde: number;
  readonly ancho: number;
  readonly escalones: number;
}
const RAIZ: Nodo = { x: EN_X.grafo, borde: BORDE.detras, ancho: 12.4, escalones: 3 };
const SUMA: Nodo = { x: EN_X.grafo, borde: BORDE.delante, ancho: 9.2, escalones: 2 };
const MAYOR: Nodo = { x: EN_X.caso, borde: BORDE.detras, ancho: 13.4, escalones: 2 };

/** La caja de un nodo, con sitio a los lados para los cables si le llega alguno. */
const base = (id: string, pieza: string, { x, borde, ancho, escalones }: Nodo, asas = 0.5): Solido =>
  caja(
    id,
    pieza,
    [x, SUELO, borde - (escalones * ESCALON) / 2],
    [ancho + 2 * asas, BASE, escalones * ESCALON + 0.8],
    'silicio',
  );

/** El centro del escalón de una tapa: la primera delante y abajo, y cada una detrás y encima de la anterior. */
const escalonDe = ({ x, borde }: Nodo, cual: number): V3 => [
  x,
  SUELO + BASE + (cual + 1) * TAPA,
  borde - (cual + 0.5) * ESCALON,
];

/** Una tapa. Ocupa de su escalón hacia atrás, para que la de encima tenga dónde apoyarse. */
function tapa(
  id: string,
  pieza: string,
  nodo: Nodo,
  cual: number,
  impresos: readonly Impreso[],
  { material = 'papel', ...mas }: Mas & { readonly material?: Material } = {},
): Solido {
  const { x, borde, ancho, escalones } = nodo;
  const fondo = (escalones - cual) * ESCALON;
  const deSuEscalon = (fondo - ESCALON) / 2;
  return caja(
    id,
    pieza,
    [x, SUELO + BASE + cual * TAPA, borde - cual * ESCALON - fondo / 2],
    [ancho, TAPA, fondo],
    material,
    {
      aparte: [0, SUBE * (cual + 1), 0],
      impresos: impresos.map((uno) => ({ ...uno, en: [uno.en[0], uno.en[1] + deSuEscalon] })),
      ...mas,
    },
  );
}

/* ---- El grafo ---- */

const CUERPO = 1.95;
/** A cuánto está cada `x` del centro de la multiplicación, y cada asa, del de la suma. */
const [LA_EQUIS, EL_ASA] = [4.3, 5.9];
const ASAS = 2.4;
/** Un cable recogido espera dentro de su tapa, donde no se ve. */
const HUNDIDO = 0.45;
/** Donde se enganchan los cables, encima de cada asa. */
const enElAsa = (lado: number): V3 => [SUMA.x + lado * EL_ASA, SUELO + BASE, SUMA.borde - ESCALON];

function raiz(estado: Estado): readonly Solido[] {
  const viva = estado.toca === 'raiz' ? 1 : 0;
  const deLaMultiplicacion = estado.toca === 'multiplicacion' ? 1 : 0;
  const pedida = estado.momento === 'pedida';
  // Donde ya ha llegado el 7, la `x` sobra.
  const equis = estado.momento === 'multiplicada' ? '' : 'x';
  const [x, , z] = escalonDe(RAIZ, 0);
  const suma = escalonDe(SUMA, 1);
  return [
    base('raiz/caja', 'raiz', RAIZ),
    tapa('raiz/cuadrado', 'raiz', RAIZ, 0, [letra('cuadrado', CUERPO)], { luz: pedida ? 1 : 0 }),
    // Mientras pone `cuadrado` tiene un solo argumento, y un solo cable.
    ...flecha(
      'raiz/a-la-suma',
      'raiz',
      [x, SUELO + BASE + TAPA - (pedida ? 0 : HUNDIDO), z + ESCALON / 2 - 0.1],
      [x, SUELO + BASE + 0.4, suma[2] - ESCALON / 2 - 0.35],
      { radio: 0.2, arco: 0.7, tendida: pedida },
      { luz: pedida ? 1 : 0 },
    ),
    ...(ya('aplicada', estado)
      ? [
          tapa(
            'multiplicacion/tapa',
            'multiplicacion',
            RAIZ,
            1,
            [
              letra(equis, CUERPO, [-LA_EQUIS, 0]),
              letra('*', 2.5, [0, 0.3]),
              letra(equis, CUERPO, [LA_EQUIS, 0]),
            ],
            { luz: deLaMultiplicacion },
          ),
          ...(estado.momento === 'multiplicada'
            ? []
            : LADOS.map(({ pieza, lado }): Solido => ({
                id: `multiplicacion/enganche-${pieza}`,
                pieza: 'multiplicacion',
                forma: 'cilindro',
                en: enElAsa(lado),
                mide: [1.7, 0.3, 1.7],
                material: 'cobre',
                luz: deLaMultiplicacion,
              }))),
        ]
      : []),
    ...(ya('multiplicada', estado)
      ? [
          tapa('raiz/resultado', 'raiz', RAIZ, 2, [letra(String(SIETE * SIETE), CUERPO)], {
            material: 'oro',
            luz: viva,
          }),
        ]
      : []),
  ];
}

const LADOS = [
  { pieza: 'flecha-izquierda', lado: -1 },
  { pieza: 'flecha-derecha', lado: 1 },
] as const;

/** Los dos cables. Salen cada uno de su `x` y llegan a las dos asas de la misma caja. */
function cables(estado: Estado): readonly Solido[] {
  const { momento, toca } = estado;
  const tendida = ya('aplicada', estado) && momento !== 'multiplicada';
  const luz = toca === 'multiplicacion' || toca === 'siete' ? 1 : 0;
  const [x, y, z] = escalonDe(RAIZ, 1);
  // Antes de que haya multiplicación, dentro de la tapa que sí está.
  const recogida = y - HUNDIDO - (ya('aplicada', estado) ? 0 : TAPA);
  return LADOS.flatMap(({ pieza, lado }) =>
    flecha(
      pieza,
      pieza,
      [x + lado * (LA_EQUIS + 0.9), tendida ? y : recogida, z + 0.5],
      [enElAsa(lado)[0], enElAsa(lado)[1] + 0.7, enElAsa(lado)[2]],
      { radio: 0.2, arco: 1.6, tendida },
      { luz, aparte: [0, SUBE, 0] },
    ),
  );
}

function suma(estado: Estado): readonly Solido[] {
  const { momento, toca } = estado;
  // Cuando ya no la señala nadie, desaparece.
  if (momento === 'multiplicada') return [];
  const [x, y, z] = escalonDe(SUMA, 0);
  const [, arriba, detras] = escalonDe(SUMA, 1);
  const juntos = momento === 'sumando' || momento === 'sumada';
  /** Los dos números. Al sumar se arriman. */
  const numero = (cual: number, lado: number): Solido =>
    caja(
      `suma/numero-${String(cual)}`,
      'suma',
      [x + lado * (juntos ? 1.95 : 2.9), y, z],
      [2.3, 0.7, 2.1],
      'oro',
      { luz: toca === 'suma' ? 1 : 0, aparte: [0, SUBE + 0.5, 0], impresos: [letra(String(cual), CUERPO)] },
    );
  return [
    base('suma/caja', 'suma', SUMA, ASAS),
    tapa('suma/tapa', 'suma', SUMA, 0, [letra('+', CUERPO)], { luz: toca === 'suma' ? 1 : 0 }),
    numero(TRES, -1),
    numero(CUATRO, 1),
    ...(ya('sumada', estado)
      ? [
          tapa('siete/tapa', 'siete', SUMA, 1, [letra(String(SIETE), CUERPO)], {
            material: 'oro',
            luz: toca === 'siete' ? 1 : 0,
          }),
        ]
      : []),
    // Aquí esperan los dos sietes que luego suben por los cables.
    ...(momento === 'sumada'
      ? LADOS.map(({ pieza }) =>
          caja(`dato/${pieza}`, 'siete', [x, arriba - 0.8, detras], [1.8, 0.5, 1.8], 'oro'),
        )
      : []),
  ];
}

/** Lo que ha llegado a cada `x` por su cable. */
function llegados({ momento }: Estado): readonly Solido[] {
  if (momento !== 'multiplicada') return [];
  const [x, y, z] = escalonDe(RAIZ, 1);
  return LADOS.map(({ pieza, lado }) =>
    caja(`dato/${pieza}`, 'siete', [x + lado * LA_EQUIS, y, z], [2.3, 0.7, 2.1], 'oro', {
      luz: 0.5,
      impresos: [letra(String(SIETE), CUERPO)],
    }),
  );
}

/* ---- El otro caso ---- */

/** El mayor de dos números es uno de ellos, y ya tiene su nodo. En la tapa solo se escribe dónde está. */
function otroCaso(): readonly Solido[] {
  const [x, y, z] = escalonDe(MAYOR, 1);
  const delante = BORDE.delante - ESCALON;
  const valor = (cual: number, lado: number): readonly Solido[] => {
    const nodo: Nodo = { x: x + lado * 3.4, borde: delante + ESCALON / 2, ancho: 4.4, escalones: 1 };
    return [
      base(`caso/${String(cual)}/caja`, 'indireccion', nodo),
      tapa(`caso/${String(cual)}`, 'indireccion', nodo, 0, [letra(String(cual), CUERPO)], {
        material: 'oro',
        tono: 0.4,
        aparte: [0, 0.6, 0],
      }),
    ];
  };
  return [
    base('caso/caja', 'indireccion', MAYOR),
    tapa('caso/llamada', 'indireccion', MAYOR, 0, [
      letra(`max(${String(OCHO)}, ${String(CINCO)})`, CUERPO, [0.9, 0]),
    ]),
    tapa('caso/indireccion', 'indireccion', MAYOR, 1, [letra('está allí', CUERPO, [0.9, 0])], {
      material: 'cobre',
    }),
    ...flecha(
      'caso/alli',
      'indireccion',
      [x - 6, y, z + 0.6],
      [x - 3.4 - 1.3, SUELO + BASE + TAPA + 0.45, delante - 0.6],
      { radio: 0.2, arco: 1.6 },
      { luz: 0, aparte: [0, SUBE, 0] },
    ),
    ...valor(OCHO, -1),
    ...valor(CINCO, 1),
  ];
}

const mesa: readonly Solido[] = [
  caja('mesa/grafo', null, [EN_X.grafo, 0, 0.2], [16.4, SUELO, 19.6], 'carton', { canto: 0.2 }),
  caja('mesa/caso', null, [EN_X.caso, 0, 0.2], [16.4, SUELO, 19.6], 'carton', {
    canto: 0.2,
    tono: -0.1,
    impresos: [letra('ya existía', 1.75, [1.1, 2.1], { letra: 'interfaz' })],
  }),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mesa,
  ...raiz(estado),
  ...suma(estado),
  ...llegados(estado),
  ...cables(estado),
  ...otroCaso(),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
