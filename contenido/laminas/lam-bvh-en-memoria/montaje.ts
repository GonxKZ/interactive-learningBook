/**
 * El mismo árbol dos veces: al fondo, con sus ramas, y en medio como está en la memoria, una fila de siete nodos
 * metidos de dos en dos en líneas de caché. Delante, la raíz abierta. De un nodo al que tiene detrás no hace falta
 * ninguna flecha. Las tres que se guardan son los arcos de la fila.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Hoja, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Campo = 'caja' | 'cuantas' | 'eje' | 'otro';

export interface Estado {
  /** El nodo que se está mirando, o `null` si no se está bajando. */
  readonly nodo: number | null;
  readonly campo: Campo | null;
  /** Los lugares de los segundos hijos, esperando a que se acabe con los primeros. El último que ha entrado, encima. */
  readonly enLaPila: readonly number[];
  /** El último salto que se ha dado: al de al lado, o al que decía la pila. */
  readonly salto: 'al-lado' | 'al-segundo' | null;
}
export const REPOSO: Estado = { nodo: null, campo: null, enLaPila: [], salto: null };
const EN_LA_RAIZ: Estado = { ...REPOSO, nodo: 0 };

export const estadoDelPaso = pasosDe({
  bajar: [
    { ...EN_LA_RAIZ, campo: 'caja' },
    { ...EN_LA_RAIZ, campo: 'cuantas' },
    { ...EN_LA_RAIZ, campo: 'eje' },
    { ...EN_LA_RAIZ, campo: 'otro', enLaPila: [4] },
    { ...REPOSO, nodo: 1, enLaPila: [4], salto: 'al-lado' },
    // En el 1 también había que elegir, y se ha apuntado su segundo hijo.
    { ...REPOSO, nodo: 2, enLaPila: [4, 3], salto: 'al-lado' },
    { ...REPOSO, nodo: 4, salto: 'al-segundo' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — El árbol —————————————————————————————————————————————————————————————————— */

interface Nodo {
  /** Su sitio en la fila, que es el orden en el que se llega a él bajando. */
  readonly lugar: number;
  readonly pieza: string;
  readonly padre: number | null;
  /** El lugar del segundo hijo. En una hoja no hay. */
  readonly segundo: number | null;
  readonly en: readonly [x: number, z: number];
}
const HOJAS = [-13.2, -5.4, 2.4, 10.2] as const;
const NIVELES = [-11.4, -8, -4.4] as const;
/** Como se guardan: detrás de cada uno, su primer hijo con todo lo que cuelga de él. */
export const NODOS: readonly Nodo[] = [
  { lugar: 0, pieza: 'arbol', padre: null, segundo: 4, en: [-1.5, NIVELES[0]] },
  { lugar: 1, pieza: 'arbol/primero', padre: 0, segundo: 3, en: [-9.3, NIVELES[1]] },
  { lugar: 2, pieza: 'arbol/hoja', padre: 1, segundo: null, en: [HOJAS[0], NIVELES[2]] },
  { lugar: 3, pieza: 'arbol/hoja', padre: 1, segundo: null, en: [HOJAS[1], NIVELES[2]] },
  { lugar: 4, pieza: 'arbol/segundo', padre: 0, segundo: 6, en: [6.3, NIVELES[1]] },
  { lugar: 5, pieza: 'arbol/hoja', padre: 4, segundo: null, en: [HOJAS[2], NIVELES[2]] },
  { lugar: 6, pieza: 'arbol/hoja', padre: 4, segundo: null, en: [HOJAS[3], NIVELES[2]] },
];

const SUELO = 0.4;
const DENTRO = 0.1;
const FICHA = [4.6, 0.8, 2.3] as const;

/** El triángulo de una hoja, al lado de su número. */
const TRIANGULO: Hoja = {
  contorno: [
    [-0.7, 0.6],
    [0, -0.65],
    [0.7, 0.6],
  ],
};
function triangulo(id: string, pieza: string, en: V3, mas: Mas): Solido {
  return { ...mas, id, pieza, forma: 'hoja', en, hoja: TRIANGULO, grosor: 0.2, material: 'cobre' };
}

function arbol({ nodo }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0, -3], turno: 0.4 };
  return [
    caja('mesa-del-arbol', 'arbol', [-1.5, 0, -7.9], [30, SUELO, 10], 'carton', mas),
    ...NODOS.flatMap(({ lugar, pieza, padre, segundo, en: [x, z] }): readonly Solido[] => {
      const suyo = NODOS.find((otro) => otro.lugar === padre);
      const luz = lugar === nodo ? 1 : 0;
      const esHoja = segundo === null;
      return [
        ...(suyo === undefined
          ? []
          : [
              {
                ...mas,
                id: `rama-${String(lugar)}`,
                pieza: 'arbol',
                forma: 'hilo' as const,
                en: [suyo.en[0], SUELO + 0.3, suyo.en[1]] as const,
                hasta: [x, SUELO + 0.3, z] as const,
                radio: 0.16,
                arco: 0,
                material: 'aluminio' as const,
              },
            ]),
        caja(`nodo-${String(lugar)}`, pieza, [x, SUELO, z], FICHA, 'papel', {
          ...mas,
          luz,
          impresos: [letra(String(lugar), 1.8, [esHoja ? -0.9 : 0, 0], { letra: 'interfaz' })],
        }),
        ...(esHoja
          ? [triangulo(`triangulo-${String(lugar)}`, pieza, [x + 1, SUELO + FICHA[1], z], { ...mas, luz })]
          : []),
      ];
    }),
  ];
}

/* — La pila ——————————————————————————————————————————————————————————————————— */

const HUECO = { x: 18.4, z: -7.9, ficha: [5.4, 0.5, 2.8] as const };
/** Lo que se levanta por detrás la segunda ficha, que se apoya en la primera. */
const APOYADA = 11;

/** Aquí esperan los números. Lo que no ha entrado todavía está dentro de la bandeja, donde no se ve. */
function pila({ enLaPila, campo }: Estado): readonly Solido[] {
  const { x, z, ficha } = HUECO;
  const [ancho, grosor, fondo] = ficha;
  const mas: Mas = { aparte: [3, 0, -3], turno: 0.4 };
  return [
    caja('bandeja-de-la-pila', 'nodo/otro', [x, 0, z], [8.4, SUELO, 10], 'carton', {
      ...mas,
      impresos: [letra('pila', 1.7, [0, 3.7], { letra: 'interfaz' })],
    }),
    ...[0, 1].map((altura): Solido => {
      const lugar = enLaPila[altura];
      const esta = lugar !== undefined;
      const sube = altura === 0 ? 0 : (Math.sin((APOYADA * Math.PI) / 180) * fondo) / 2;
      return caja(
        `en-la-pila-${String(altura)}`,
        'nodo/otro',
        [x, esta ? SUELO + sube : DENTRO, z - 3.4 + altura * 2.6],
        [ancho, esta ? grosor : 0.1, fondo],
        'papel',
        {
          ...mas,
          giro: [altura === 0 || !esta ? 0 : APOYADA, 0, 0],
          luz: campo === 'otro' ? 1 : 0,
          impresos: esta
            ? [letra(String(lugar), 2, [0, altura === 0 ? -0.55 : 0], { letra: 'interfaz' })]
            : [],
        },
      );
    }),
  ];
}

/* — La fila de nodos ——————————————————————————————————————————————————————————— */

const LINEA = 11.1;
const ENTRE_LINEAS = 0.5;
const CELDA = 5.3;
const FILA = 0.6;
const enCelda = (lugar: number): number => {
  const linea = Math.floor(lugar / 2);
  return (linea - 1.5) * (LINEA + ENTRE_LINEAS) + (lugar % 2 === 0 ? -1 : 1) * (CELDA / 2 + 0.07);
};
const BYTES_POR_NODO = 32;
const POR_LINEA = 2;

function fila({ nodo, salto }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0, 0], turno: 0.6 };
  const enLinea = nodo === null ? null : Math.floor(nodo / POR_LINEA);
  return [
    ...Array.from({ length: Math.ceil(NODOS.length / POR_LINEA) }, (_, linea) =>
      caja(
        `linea-${String(linea)}`,
        'fila/linea',
        [(linea - 1.5) * (LINEA + ENTRE_LINEAS), 0, FILA + 0.45],
        [LINEA, SUELO, 4.3],
        'carton',
        {
          ...mas,
          luz: linea === enLinea && salto === 'al-lado' ? 0.6 : 0,
          impresos: [
            letra(`byte ${String(linea * POR_LINEA * BYTES_POR_NODO)}`, 1.4, [-3, 1.4], {
              letra: 'interfaz',
            }),
          ],
        },
      ),
    ),
    ...NODOS.flatMap(({ lugar, segundo }): readonly Solido[] => {
      const luz = lugar === nodo ? 1 : 0;
      const x = enCelda(lugar);
      return [
        caja(`celda-${String(lugar)}`, 'fila', [x, SUELO, FILA - 0.2], [CELDA, 0.9, 2.5], 'papel', {
          ...mas,
          luz,
          tono: lugar % 2 === 0 ? 0 : -0.12,
          impresos: [letra(String(lugar), 1.8, [segundo === null ? -1 : 0, 0], { letra: 'interfaz' })],
        }),
        ...(segundo === null
          ? [
              triangulo(`celda-${String(lugar)}-triangulo`, 'fila', [x + 1.1, SUELO + 0.9, FILA - 0.2], {
                ...mas,
                luz,
              }),
            ]
          : []),
      ];
    }),
    // Lo único que se apunta: dónde está el segundo hijo de cada nodo de dentro.
    ...NODOS.flatMap(({ lugar, segundo }) =>
      segundo === null
        ? []
        : flecha(
            `salto-${String(lugar)}`,
            'fila',
            [enCelda(lugar) + 1.2, SUELO + 0.9, FILA - 1.1],
            [enCelda(segundo) - 1.2, SUELO + 0.9, FILA - 1.1],
            { arco: 0.5 + 0.35 * (segundo - lugar), radio: 0.13 },
            { ...mas, luz: lugar === 0 && salto === 'al-segundo' ? 1 : 0 },
          ),
    ),
  ];
}

/* — La raíz por dentro ————————————————————————————————————————————————————————— */

const BYTE = 1.8;
const PRIMER_BYTE = -22.1;
interface Parte {
  readonly id: string;
  readonly campo: Campo | null;
  readonly bytes: number;
  readonly texto: string;
  readonly nombre?: string;
  /** Lo que se aparta el nombre de su casilla, para no pisar al de al lado. */
  readonly corre?: number;
}
/** En la primera fila, la caja, y en la segunda, los ocho bytes de todo lo demás. Las dos a la misma escala. */
const POR_DENTRO: readonly (readonly Parte[])[] = [
  ['x menor', 'y menor', 'z menor', 'x mayor', 'y mayor', 'z mayor'].map((texto) => ({
    id: texto.replace(' ', '-'),
    campo: 'caja',
    bytes: 4,
    texto,
  })),
  [
    { id: 'otro', campo: 'otro', bytes: 4, texto: '4', nombre: '2.º hijo' },
    { id: 'cuantas', campo: 'cuantas', bytes: 2, texto: '0', nombre: 'cuenta' },
    { id: 'eje', campo: 'eje', bytes: 1, texto: 'x', nombre: 'eje', corre: 0.9 },
    { id: 'relleno', campo: null, bytes: 1, texto: '' },
  ],
];

function raiz({ campo }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0, 3], turno: 0.2 };
  const [medio, fondo] = [8.45, 9.9];
  const ancho = 45.2;
  const filas = [medio - 3.1, medio + 0.3];
  return [
    caja('mesa-de-la-raiz', 'nodo', [0, 0, medio], [ancho, SUELO, fondo], 'carton', {
      ...mas,
      impresos: [
        letra('la raíz, en 32 bytes', 2, [8.4, 0.7], { letra: 'interfaz' }),
        ...(POR_DENTRO[1] ?? []).flatMap(({ nombre, bytes, corre = 0 }, i, todas) => {
          const antes = todas.slice(0, i).reduce((va, otra) => va + otra.bytes, 0);
          return nombre === undefined
            ? []
            : [
                letra(nombre, 1.85, [PRIMER_BYTE + (antes + bytes / 2) * BYTE + corre, 3.4], {
                  letra: 'interfaz',
                }),
              ];
        }),
      ],
    }),
    ...POR_DENTRO.flatMap((partes, cual) =>
      partes.map(({ id, campo: suyo, bytes, texto }, i) => {
        const antes = partes.slice(0, i).reduce((va, otra) => va + otra.bytes, 0);
        const encendido = suyo !== null && suyo === campo;
        return caja(
          `parte-${id}`,
          suyo === null ? 'nodo' : `nodo/${suyo}`,
          [PRIMER_BYTE + (antes + bytes / 2) * BYTE, SUELO, filas[cual] ?? medio],
          [bytes * BYTE - 0.1, suyo === null ? 0.15 : 0.8, 2.7],
          suyo === null ? 'aluminio' : 'papel',
          {
            ...mas,
            luz: encendido ? 1 : 0,
            tono: i % 2 === 0 ? 0 : -0.12,
            impresos:
              texto === '' ? [] : [letra(texto, suyo === 'caja' ? 1.95 : 2.1, [0, 0], { letra: 'interfaz' })],
          },
        );
      }),
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...arbol(estado),
  ...pila(estado),
  ...fila(estado),
  ...raiz(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-9, pose: POSE, solidos: solidos(estado) });
