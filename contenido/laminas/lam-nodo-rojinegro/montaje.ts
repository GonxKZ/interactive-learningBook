/**
 * Un nodo abierto, con sus 48 bytes en seis filas de ocho, y dos árboles con las mismas nueve claves. El de atrás es el
 * rojinegro: un armazón de alambre con fichas negras y rojas. El de delante es el 2-3-4, con sus claves en bandejas de una
 * o de tres. Al despiezarlo, cada ficha cae en su bandeja, y las rojas acaban en la misma que la negra de la que cuelgan.
 *
 * El nodo abierto es el de la clave 6, y en cada puntero pone a qué clave lleva.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Las claves ---- */

type Color = 'negra' | 'roja';
interface Clave {
  readonly color: Color;
  /** El piso en el rojinegro, contando desde la raíz. */
  readonly piso: number;
  readonly padre: number | null;
  readonly pieza: string;
  /** La bandeja que le toca en el 2-3-4, y su sitio en ella. */
  readonly bandeja: string;
  readonly lugar: number;
}

/** El que sale al meter 1, 9, 2, 8, 3, 7, 4, 6 y 5. */
const CLAVES: Readonly<Record<number, Clave>> = {
  1: { color: 'negra', piso: 2, padre: 2, pieza: 'arbol/suelta', bandeja: 'del-1', lugar: 0 },
  2: { color: 'roja', piso: 1, padre: 4, pieza: 'arbol/raiz', bandeja: 'arriba', lugar: 0 },
  3: { color: 'negra', piso: 2, padre: 2, pieza: 'arbol/suelta', bandeja: 'del-3', lugar: 0 },
  4: { color: 'negra', piso: 0, padre: null, pieza: 'arbol/raiz', bandeja: 'arriba', lugar: 1 },
  5: { color: 'roja', piso: 3, padre: 6, pieza: 'arbol/llena', bandeja: 'del-6', lugar: 0 },
  6: { color: 'negra', piso: 2, padre: 8, pieza: 'arbol/llena', bandeja: 'del-6', lugar: 1 },
  7: { color: 'roja', piso: 3, padre: 6, pieza: 'arbol/llena', bandeja: 'del-6', lugar: 2 },
  8: { color: 'roja', piso: 1, padre: 4, pieza: 'arbol/raiz', bandeja: 'arriba', lugar: 2 },
  9: { color: 'negra', piso: 2, padre: 8, pieza: 'arbol/suelta', bandeja: 'del-9', lugar: 0 },
};
const TODAS = Object.entries(CLAVES).map(([clave, suya]) => [Number(clave), suya] as const);

/** Una ficha está en su sitio del armazón, al lado de su padre o en su bandeja. */
type Donde = 'armazon' | 'con-su-padre' | 'bandeja';

export interface Estado {
  /** Las que no están en el armazón. */
  readonly movidas: Readonly<Record<number, Donde>>;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const fichas = (...claves: readonly number[]): readonly string[] =>
  claves.map((clave) => `ficha-${String(clave)}`);
const alambres = (...claves: readonly number[]): readonly string[] =>
  claves.map((clave) => `alambre-${String(clave)}`);
const en = (donde: Donde, ...claves: readonly number[]): Estado['movidas'] =>
  Object.fromEntries(claves.map((clave) => [clave, donde]));

export const REPOSO: Estado = { movidas: {}, luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  buscar: [
    { movidas: {}, luces: [...fichas(4, 8), ...alambres(8, 6)] },
    { movidas: {}, luces: [...fichas(6, 5), ...alambres(5)] },
    { movidas: {}, luces: ['fila-clave', 'fila-izquierdo'] },
    { movidas: {}, luces: ['fila-color'] },
  ],
  'mismo-arbol': [
    { movidas: en('con-su-padre', 2, 8), luces: fichas(2, 4, 8) },
    { movidas: en('bandeja', 2, 4, 8), luces: fichas(2, 4, 8) },
    { movidas: en('bandeja', 1, 2, 3, 4, 8, 9), luces: fichas(1, 3, 9) },
    { movidas: en('bandeja', 1, 2, 3, 4, 5, 6, 7, 8, 9), luces: fichas(1, 3, 5, 6, 7, 9) },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const FICHA = { ancho: 2, alto: 0.45 } as const;
/** Lo que hay de una clave a la siguiente en el armazón, y en medio de qué va todo él. */
const ENTRE = 2.9;
const CENTRO = 7.4;
const xDe = (clave: number): number => CENTRO + (clave - 5) * ENTRE;

const TABLA = 0.35;
const { giro, punto } = atril([0, 0, 7.4]);
/** Las puntas del armazón. La de atrás es la raíz, que es también la más alta. */
const ATRAS = { y: 6.7, z: -7 } as const;
const DELANTE = { y: 3.4, z: -1.4 } as const;
const PISOS = 3;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/* ---- El rojinegro ---- */

const enElArmazon = (clave: number, piso: number): V3 => {
  const baja = piso / PISOS;
  return [xDe(clave), ATRAS.y + (DELANTE.y - ATRAS.y) * baja, ATRAS.z + (DELANTE.z - ATRAS.z) * baja];
};

/** Un aro por clave, y un alambre a su padre. Todo cuelga de la raíz, que está en lo alto de un mástil. */
function elArmazon(estado: Estado): readonly Solido[] {
  const [mx, my, mz] = enElArmazon(4, 0);
  return [
    {
      ...{ id: 'mastil', pieza: 'arbol', forma: 'cilindro', material: 'aluminio' },
      ...{ en: [mx, 0, mz - 0.7], mide: [0.35, my - 0.1, 0.35] },
    },
    ...TODAS.flatMap(([clave, { piso, padre, pieza }]): readonly Solido[] => {
      const [x, y, z] = enElArmazon(clave, piso);
      const id = `alambre-${String(clave)}`;
      const deArriba = padre === null ? null : enElArmazon(padre, piso - 1);
      return [
        {
          ...{ id: `aro-${String(clave)}`, pieza, forma: 'cilindro', material: 'aluminio' },
          ...{ en: [x, y - 0.12, z - 0.08], giro },
          mide: [FICHA.ancho + 0.3, 0.14, FICHA.ancho + 0.3],
        },
        ...(deArriba === null
          ? []
          : [
              {
                ...{ id, pieza, forma: 'hilo', material: 'aluminio', radio: 0.1, luz: luzDe(estado, id) },
                ...{
                  en: [deArriba[0], deArriba[1] - 0.2, deArriba[2] - 0.15],
                  hasta: [x, y - 0.2, z - 0.15],
                },
              } satisfies Solido,
            ]),
      ];
    }),
  ];
}

/* ---- El 2-3-4 ---- */

const CASILLA = { paso: 2.2, ancho: 2.1, alto: 0.3, fondo: 2.1 } as const;
interface Bandeja {
  readonly claves: readonly number[];
  readonly pieza: string;
  readonly x: number;
  readonly sube: number;
}
const DE_ARRIBA = { x: CENTRO, sube: 5.5 } as const;
const HOJAS = 1.45;
const BANDEJAS: Readonly<Record<string, Bandeja>> = {
  arriba: { claves: [2, 4, 8], pieza: 'ancho/arriba', ...DE_ARRIBA },
  'del-1': { claves: [1], pieza: 'ancho/hojas', x: xDe(1), sube: HOJAS },
  'del-3': { claves: [3], pieza: 'ancho/hojas', x: xDe(3) - 0.4, sube: HOJAS },
  'del-6': { claves: [5, 6, 7], pieza: 'ancho/hojas', x: xDe(6), sube: HOJAS },
  'del-9': { claves: [9], pieza: 'ancho/hojas', x: xDe(9), sube: HOJAS },
};
const DE_ABAJO = ['del-1', 'del-3', 'del-6', 'del-9'] as const;

const enLaBandeja = (cual: string, lugar: number, encima: number): V3 => {
  const { claves, x, sube } = BANDEJAS[cual] ?? { claves: [], ...DE_ARRIBA };
  return punto(x + (lugar - (claves.length - 1) / 2) * CASILLA.paso, sube, TABLA + encima);
};

const elAncho = ({ movidas }: Estado): readonly Solido[] => [
  ...Object.entries(BANDEJAS).flatMap(([cual, { claves, pieza, x, sube }]): readonly Solido[] => [
    caja(
      `bandeja-${cual}`,
      pieza,
      punto(x, sube),
      [claves.length * CASILLA.paso + 0.5, TABLA, CASILLA.fondo + 0.55],
      'carton',
      { giro },
    ),
    ...claves.map((clave, lugar) =>
      caja(
        `casilla-${String(clave)}`,
        pieza,
        enLaBandeja(cual, lugar, 0),
        [CASILLA.ancho, CASILLA.alto, CASILLA.fondo],
        'papel',
        // Con su ficha encima, el número se lee en ella.
        { giro, impresos: movidas[clave] === 'bandeja' ? [] : [letra(String(clave), 1.35)] },
      ),
    ),
  ]),
  // De tres claves salen cuatro caminos: uno por cada hueco entre ellas y los dos de las puntas.
  ...DE_ABAJO.flatMap((cual, lugar) =>
    flecha(
      `camino-${cual}`,
      'ancho',
      punto(DE_ARRIBA.x + (lugar - 1.5) * CASILLA.paso, DE_ARRIBA.sube - CASILLA.fondo / 2 - 0.1, 0.25),
      punto(BANDEJAS[cual]?.x ?? 0, HOJAS + CASILLA.fondo / 2 + 0.35, 0.3),
      { arco: 0.15, radio: 0.09, material: 'aluminio' },
      { luz: 0 },
    ),
  ),
];

/** Las fichas. Una que se mueve es la misma en todos los pasos, y va de un sitio a otro. */
const lasFichas = (estado: Estado): readonly Solido[] =>
  TODAS.map(([clave, { color, piso, padre, pieza, bandeja, lugar }]): Solido => {
    const donde = estado.movidas[clave] ?? 'armazon';
    const suya = enLaBandeja(bandeja, lugar, CASILLA.alto);
    const id = `ficha-${String(clave)}`;
    let sitio = enElArmazon(clave, piso);
    if (donde === 'bandeja') sitio = suya;
    if (donde === 'con-su-padre' && padre !== null) {
      const [x, y, z] = enElArmazon(padre, piso - 1);
      sitio = [x + Math.sign(clave - padre) * (FICHA.ancho + 0.25), y, z];
    }
    return {
      ...{ id, pieza, forma: 'cilindro', en: sitio, giro },
      material: color === 'negra' ? 'resina' : 'cobre',
      ...(color === 'roja' && { tono: -0.25 }),
      mide: [FICHA.ancho, FICHA.alto, FICHA.ancho],
      impresos: [letra(String(clave), 1.35, [0, 0], { tinta: color === 'negra' ? 'claro' : 'tinta' })],
      luz: luzDe(estado, id),
      // Al despiezarlo, cada una cae en su bandeja.
      aparte: [suya[0] - sitio[0], suya[1] - sitio[1], suya[2] - sitio[2]],
      turno: piso / (PISOS + 1),
    };
  });

/* ---- El nodo de la 6, abierto ---- */

const FILA = { ancho: 9.6, fondo: 1.5, paso: 1.62, alto: 0.45 } as const;
const DEL_NODO = -14.6;
interface Fila {
  readonly id: string;
  readonly pieza: string;
  readonly dice: string;
  readonly vale: string;
  readonly material: Solido['material'];
}
const FILAS: readonly Fila[] = [
  { id: 'padre', pieza: 'nodo/padre', dice: 'padre', vale: 'a la 8', material: 'aluminio' },
  { id: 'izquierdo', pieza: 'nodo/izquierdo', dice: 'izquierdo', vale: 'a la 5', material: 'aluminio' },
  { id: 'derecho', pieza: 'nodo/derecho', dice: 'derecho', vale: 'a la 7', material: 'aluminio' },
  { id: 'clave', pieza: 'nodo/pareja', dice: 'clave', vale: '6', material: 'papel' },
  { id: 'valor', pieza: 'nodo/pareja', dice: 'valor', vale: '', material: 'papel' },
];
/** La fila 0 es la de más arriba, y es la del color. */
const subeDe = (fila: number): number => 0.95 + (FILAS.length - fila) * FILA.paso;
const PIEZAS_DE_LAS_FILAS = ['nodo/color', ...FILAS.map(({ pieza }) => pieza)];
const LARGO = subeDe(0) + FILA.fondo / 2 + 0.25;

function elNodo(estado: Estado): readonly Solido[] {
  const rotulo = (texto: string, x: number) => letra(texto, 1.1, [x, 0], { letra: 'interfaz' });
  const media = FILA.ancho / 2;
  /** Al despiezarlo, la pareja se separa de lo que hace falta para el árbol. */
  const alApartar = (pieza: string): V3 => (pieza === 'nodo/pareja' ? [0, 0, 1.5] : [0, 0.9, 0]);
  return [
    caja(
      'tabla-del-nodo',
      'nodo',
      punto(DEL_NODO - 0.8, LARGO / 2),
      [FILA.ancho + 2.1, TABLA, LARGO],
      'carton',
      { giro },
    ),
    // El byte en el que empieza cada fila va con ella.
    ...PIEZAS_DE_LAS_FILAS.map((pieza, fila) =>
      caja(
        `byte-${String(fila * 8)}`,
        pieza,
        punto(DEL_NODO - media - 0.85, subeDe(fila), TABLA),
        [1.55, 0.12, FILA.fondo],
        'papel',
        { giro, impresos: [letra(String(fila * 8), 1)], aparte: alApartar(pieza) },
      ),
    ),
    caja(
      'fila-color',
      'nodo/color',
      punto(DEL_NODO - media / 2, subeDe(0), TABLA),
      [media - 0.1, FILA.alto, FILA.fondo],
      'resina',
      {
        giro,
        luz: luzDe(estado, 'fila-color'),
        impresos: [letra('color 1', 1.1, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
        aparte: alApartar('nodo/color'),
      },
    ),
    // Los cuatro que quedan vacíos para que el puntero caiga en un múltiplo de 8.
    caja(
      'hueco',
      'nodo/color',
      punto(DEL_NODO + media / 2, subeDe(0), TABLA),
      [media - 0.1, 0.12, FILA.fondo],
      'carton',
      { giro, tono: -0.35 },
    ),
    ...FILAS.map(({ id, pieza, dice, vale, material }, lugar) =>
      caja(
        `fila-${id}`,
        pieza,
        punto(DEL_NODO, subeDe(lugar + 1), TABLA),
        [FILA.ancho - 0.1, FILA.alto, FILA.fondo],
        material,
        {
          giro,
          luz: luzDe(estado, `fila-${id}`),
          impresos: [rotulo(dice, vale === '' ? 0 : -1.9), ...(vale === '' ? [] : [rotulo(vale, 2.7)])],
          aparte: alApartar(pieza),
        },
      ),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elNodo(estado),
  ...elArmazon(estado),
  ...elAncho(estado),
  ...lasFichas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
