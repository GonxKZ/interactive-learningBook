/**
 * La tabla, como un mapa con relieve: cada casilla es tan alta como el número que lleva, así que el camino más corto es
 * el que menos sube. Se rellena sola por filas, y mientras una casilla no está calculada se queda en el suelo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const DE = Array.from('maceta');
const A = Array.from('carpeta');
type Casilla = readonly [fila: number, columna: number];
const FILAS = Array.from({ length: DE.length + 1 }, (_, i) => i);
const COLUMNAS = Array.from({ length: A.length + 1 }, (_, j) => j);

/** La distancia de edición de las primeras `i` letras de una palabra a las primeras `j` de la otra. */
const TABLA: readonly (readonly number[])[] = FILAS.reduce<readonly (readonly number[])[]>((tabla, i) => {
  const fila: number[] = [];
  for (const j of COLUMNAS) {
    const arriba = tabla[i - 1]?.[j] ?? Infinity;
    const izquierda = fila[j - 1] ?? Infinity;
    const diagonal = tabla[i - 1]?.[j - 1] ?? Infinity;
    fila.push(
      i + j === 0 ? 0 : Math.min(arriba + 1, izquierda + 1, diagonal + (DE[i - 1] === A[j - 1] ? 0 : 1)),
    );
  }
  return [...tabla, fila];
}, []);
const vale = ([i, j]: Casilla): number => TABLA[i]?.[j] ?? 0;
const iguales = ([i, j]: Casilla): boolean => i > 0 && j > 0 && DE[i - 1] === A[j - 1];

/** Cambiar la eme, dejar la a, poner la erre, cambiar la ce y dejar «eta». */
const CAMINO: readonly Casilla[] = [
  [0, 0],
  [1, 1],
  [2, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
];
const UNA: Casilla = [3, 4];
const LLEGADA: Casilla = [DE.length, A.length];
const esLa = ([i, j]: Casilla, [k, l]: Casilla): boolean => i === k && j === l;

type Encendido =
  | 'tabla/salida'
  | 'tabla/arriba'
  | 'tabla/izquierda'
  | 'tabla/casilla'
  | 'flechas/diagonal'
  | 'flechas/gratis'
  | 'flechas/derecha'
  | 'camino/llegada';
export interface Estado {
  /** Hasta qué casilla se ha rellenado, por filas. Las de los dos bordes pueden estar escritas desde antes. */
  readonly rellena: Casilla | 'arriba' | 'bordes';
  /** Hasta qué casilla del camino ha llegado la ficha. */
  readonly andado: number | null;
  readonly enciende: Encendido | null;
}

export const REPOSO: Estado = { rellena: LLEGADA, andado: CAMINO.length - 1, enciende: null };

const andando = (andado: number, enciende: Encendido): Estado => ({ rellena: LLEGADA, andado, enciende });
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'el-mas-corto': [
    andando(0, 'tabla/salida'),
    andando(1, 'flechas/diagonal'),
    andando(2, 'flechas/gratis'),
    andando(3, 'flechas/derecha'),
    andando(4, 'tabla/casilla'),
    andando(7, 'camino/llegada'),
  ],
  'por-filas': [
    { rellena: 'arriba', andado: null, enciende: 'tabla/arriba' },
    { rellena: 'bordes', andado: null, enciende: 'tabla/izquierda' },
    { rellena: UNA, andado: null, enciende: 'tabla/casilla' },
    { rellena: LLEGADA, andado: null, enciende: 'camino/llegada' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const estaEscrita = ([i, j]: Casilla, { rellena }: Estado): boolean => {
  if (i === 0) return true;
  if (rellena === 'arriba') return false;
  if (j === 0 || rellena === 'bordes') return j === 0;
  return i < rellena[0] || (i === rellena[0] && j <= rellena[1]);
};

const PASO = 3;
const LADO = 2.2;
const enX = (j: number): number => (j - A.length / 2) * PASO;
const enZ = (i: number): number => (i - DE.length / 2) * PASO;
/** Lo que sube el relieve por cada letra que hay que tocar. */
const RELIEVE = 0.5;
const altoDe = (casilla: Casilla, estado: Estado): number =>
  estaEscrita(casilla, estado) ? 0.7 + vale(casilla) * RELIEVE : 0.25;

const piezaDe = (casilla: Casilla): string => {
  const [i, j] = casilla;
  if (i + j === 0) return 'tabla/salida';
  if (i === 0) return 'tabla/arriba';
  if (j === 0) return 'tabla/izquierda';
  if (esLa(casilla, UNA)) return 'tabla/casilla';
  if (esLa(casilla, LLEGADA)) return 'camino/llegada';
  return CAMINO.some((una) => esLa(una, casilla)) ? 'camino' : 'tabla';
};
/** Al separarla suben los bordes y el camino, y lo demás se queda en la mesa. */
const SUBE = { aparte: [0, 1.2, 0], turno: 0.4 } as const;

const casillas = (estado: Estado): readonly Solido[] =>
  FILAS.flatMap((i) =>
    COLUMNAS.map((j) => {
      const casilla: Casilla = [i, j];
      const pieza = piezaDe(casilla);
      const escrita = estaEscrita(casilla, estado);
      const paso = CAMINO.findIndex((una) => esLa(una, casilla));
      const pisada = estado.andado !== null && paso >= 0 && paso <= estado.andado;
      return caja(
        `casilla-${String(i)}-${String(j)}`,
        pieza,
        [enX(j), 0, enZ(i)],
        [LADO, altoDe(casilla, estado), LADO],
        pisada ? 'dato' : 'papel',
        {
          tono: (i + j) % 2 === 0 ? 0 : -0.1,
          luz: estado.enciende === pieza && escrita ? 1 : pisada ? 0.3 : 0,
          impresos: escrita ? [letra(String(vale(casilla)), 1.4)] : [],
          ...(pieza === 'tabla' ? {} : SUBE),
        },
      );
    }),
  );

/** Las letras de las dos palabras. Las de arriba suben con su columna, para que no las tape. */
const palabras = (): readonly Solido[] =>
  [
    ...A.map((cual, j) => ({
      id: `columna-${String(j + 1)}`,
      cual,
      en: [enX(j + 1), 0, enZ(0) - 2.6] as const,
      alto: 0.7 + vale([0, j + 1]) * RELIEVE,
      // Con la fila que tienen delante, o la fila las taparía.
      mas: SUBE,
    })),
    ...DE.map((cual, i) => ({
      id: `fila-${String(i + 1)}`,
      cual,
      en: [enX(0) - 2.7, 0, enZ(i + 1)] as const,
      alto: 0.3,
      mas: {},
    })),
  ].map(({ id, cual, en, alto, mas }) =>
    caja(`letra-${id}`, 'tabla', en, [1.9, alto, 1.9], 'cobre', { ...mas, impresos: [letra(cual, 1.6)] }),
  );

/** De qué casilla se viene con cada clase de flecha. */
const CLASES = {
  abajo: { fila: 1, columna: 0 },
  derecha: { fila: 0, columna: 1 },
  diagonal: { fila: 1, columna: 1 },
} as const;
type Clase = keyof typeof CLASES;

/** Una flecha va del borde de una casilla al de la siguiente, a la altura de cada una. */
function flechaHasta(hasta: Casilla, clase: Clase, estado: Estado): readonly Solido[] {
  const { fila, columna } = CLASES[clase];
  const de: Casilla = [hasta[0] - fila, hasta[1] - columna];
  if (de[0] < 0 || de[1] < 0 || !estaEscrita(hasta, estado) || !estaEscrita(de, estado)) return [];
  const gratis = clase === 'diagonal' && iguales(hasta);
  const paso = CAMINO.findIndex((una) => esLa(una, hasta));
  const antes = CAMINO[paso - 1];
  const andada =
    estado.andado !== null && paso > 0 && paso <= estado.andado && antes !== undefined && esLa(antes, de);
  const pieza = `flechas/${gratis ? 'gratis' : clase}`;
  // La casilla de «mac» y «carp» mira a sus tres vecinas a la vez.
  const mira = estado.enciende === 'tabla/casilla' && esLa(hasta, UNA);
  const punto = ([i, j]: Casilla, lado: 1 | -1): V3 => [
    enX(j) + (columna * lado * LADO) / 2.3,
    altoDe([i, j], estado) + 0.05,
    enZ(i) + (fila * lado * LADO) / 2.3,
  ];
  return [
    {
      id: `flecha-${clase}-${String(hasta[0])}-${String(hasta[1])}`,
      pieza,
      forma: 'hilo',
      en: punto(de, 1),
      hasta: punto(hasta, -1),
      radio: andada || mira ? 0.2 : gratis ? 0.15 : 0.07,
      // Lo andado va a saltos, de casilla en casilla.
      arco: andada ? 0.35 : 0,
      material: gratis ? 'oro' : 'cobre',
      luz: andada || mira ? 1 : 0,
      // Las del camino, con sus casillas. Las demás, poco: si no, cruzarían los números de la fila de detrás.
      ...(andada ? SUBE : { aparte: [0, 0.3, 0], turno: 0 }),
    },
  ];
}

const flechas = (estado: Estado): readonly Solido[] =>
  FILAS.flatMap((i) =>
    COLUMNAS.flatMap((j) => [
      ...flechaHasta([i, j], 'abajo', estado),
      ...flechaHasta([i, j], 'derecha', estado),
      ...flechaHasta([i, j], 'diagonal', estado),
    ]),
  );

/** La ficha que hace el camino. */
function ficha(estado: Estado): readonly Solido[] {
  const aqui = estado.andado === null ? undefined : CAMINO[estado.andado];
  if (aqui === undefined) return [];
  return [
    {
      id: 'ficha',
      pieza: 'camino',
      forma: 'cilindro',
      en: [enX(aqui[1]) + 0.62, altoDe(aqui, estado), enZ(aqui[0]) - 0.62],
      mide: [0.8, 0.9, 0.8],
      material: 'dato',
      luz: 1,
      aparte: [0, 1.6, 0],
      turno: 0.4,
    },
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...casillas(estado),
  ...palabras(),
  ...flechas(estado),
  ...ficha(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -14, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
