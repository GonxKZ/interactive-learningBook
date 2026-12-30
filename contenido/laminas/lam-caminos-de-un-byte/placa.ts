/**
 * Los caminos de un byte, en sólidos: una placa con dos procesadores, su memoria y dos tarjetas. Aquí va lo que está
 * siempre igual. Lo que cambia de un paso a otro está en `montaje.ts`.
 *
 * Las tarjetas y los módulos van tumbados para ver lo que llevan, y lo que hay dentro de cada chip está ampliado. Uno de
 * los núcleos es mayor que los demás porque es el que se abre. La lámina lo dice.
 *
 * Una unidad es, más o menos, un centímetro. La placa tiene su cara de arriba en y = 0.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que admite un sólido de los que van repetidos. */
export type Extra = Mas & Partial<Pick<Solido, 'copias'>>;

/** Una caja, sola o repetida. */
export const bloque = (
  id: string,
  pieza: string | null,
  en: V3,
  mide: V3,
  material: Material,
  { copias, ...mas }: Extra = {},
): Solido => ({ ...caja(id, pieza, en, mide, material, mas), ...(copias !== undefined && { copias }) });

/** El nombre de una pieza, impreso en ella. */
const nombre = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'] = [0, 0],
  tinta: Impreso['tinta'] = 'claro',
): Pick<Extra, 'impresos'> => ({ impresos: [{ texto, en, cuerpo, tinta }] });

/* ---- El procesador ---- */

const CHIP = 0.8;
/** Cara de arriba del silicio: encima va todo lo que hay dentro del procesador. */
export const DADO = 1.5;
/** El núcleo que se abre: el centro de su planta y lo que mide. */
export const NUCLEO = { x: 0.9, z: -9.25, ancho: 10.6, fondo: 6.9 } as const;
/** Lo que se levanta el suelo del núcleo. Encima van sus cachés, sus unidades y sus huecos. */
export const SUELO = DADO + 0.5;
export const L3 = { x: -6.5, z: -1.8 } as const;
export const CONTROLADOR = { x: -8, z: 4.6 } as const;
export const IOMMU = { x: 5.6, z: -1 } as const;

/** Lo de dentro del procesador se levanta por capas: primero los núcleos, y al final el silicio. */
export const ALZA = {
  dentro: { aparte: [0, 11.5, 0], turno: 0 },
  nucleos: { aparte: [0, 9, 0], turno: 0 },
  l3: { aparte: [0, 6.5, 0], turno: 0.15 },
  red: { aparte: [0, 4, 0], turno: 0.3 },
  borde: { aparte: [0, 6.5, 0], turno: 0.15 },
  dado: { aparte: [0, 2, 0], turno: 0.45 },
} as const satisfies Readonly<Record<string, Extra>>;

const OTROS_NUCLEOS = { x: -15, paso: 4.1, mide: [3.6, 0.5, 5.6] } as const;

const PROCESADOR: readonly Solido[] = [
  bloque('procesador', 'procesador', [-4, 0, -3], [30, CHIP, 24], 'laca', {
    tono: 0.25,
    ...nombre('procesador', 1.5, [9.2, 10.9]),
  }),
  bloque('procesador/silicio', 'procesador', [-4, CHIP, -3], [26, DADO - CHIP, 20], 'silicio', {
    tono: -0.45,
    ...ALZA.dado,
  }),
  bloque('otros-nucleos', 'procesador', [OTROS_NUCLEOS.x, DADO, -9.9], OTROS_NUCLEOS.mide, 'silicio', {
    tono: 0.05,
    copias: { cuantas: [3, 1, 1], paso: [OTROS_NUCLEOS.paso, 1, 1] },
    ...ALZA.nucleos,
  }),
  bloque('otros-nucleos/caches', 'procesador', [OTROS_NUCLEOS.x, SUELO, -8.2], [2.9, 0.3, 1.7], 'silicio', {
    tono: 0.35,
    copias: { cuantas: [3, 1, 1], paso: [OTROS_NUCLEOS.paso, 1, 1] },
    ...ALZA.nucleos,
  }),
  bloque('nucleo', 'nucleo', [NUCLEO.x, DADO, NUCLEO.z], [NUCLEO.ancho, 0.5, NUCLEO.fondo], 'silicio', {
    tono: 0.3,
    ...ALZA.nucleos,
  }),
  bloque('caches-propias/l1', 'caches-propias', [NUCLEO.x - 3.3, SUELO, -7.2], [3, 0.7, 2.2], 'silicio', {
    tono: 0.7,
    ...nombre('L1', 1.4, [0, 0], 'tinta'),
    ...ALZA.dentro,
  }),
  bloque('caches-propias/l2', 'caches-propias', [NUCLEO.x + 1.75, SUELO, -7.2], [6.6, 0.7, 2.2], 'silicio', {
    tono: 0.55,
    ...nombre('L2', 1.4, [0, 0], 'tinta'),
    ...ALZA.dentro,
  }),
  bloque('cache-compartida', 'cache-compartida', [L3.x - 6.75, DADO, L3.z], [4.2, 0.8, 4], 'silicio', {
    tono: 0.45,
    copias: { cuantas: [4, 1, 1], paso: [4.5, 1, 1] },
    ...ALZA.l3,
  }),
  // La red pasa por debajo de los núcleos y por encima del controlador, y une los dos lados.
  ...(
    [
      ['arriba', [L3.x, DADO, L3.z - 3.1], [20.6, 0.35, 0.8]],
      ['abajo', [L3.x, DADO, L3.z + 3.1], [20.6, 0.35, 0.8]],
      ['izquierda', [L3.x - 9.9, DADO, L3.z], [0.8, 0.35, 5.4]],
      ['derecha', [L3.x + 9.9, DADO, L3.z], [0.8, 0.35, 5.4]],
    ] as const
  ).map(([lado, en, mide]) => bloque(`red-del-chip/${lado}`, 'red-del-chip', en, mide, 'cobre', ALZA.red)),
  bloque(
    'controlador-de-memoria',
    'controlador-de-memoria',
    [CONTROLADOR.x - 0.35, DADO, CONTROLADOR.z],
    [15.7, 0.7, 3.8],
    'silicio',
    {
      tono: 0.25,
      // En dos renglones y a un lado: por el otro cruzan las líneas, y una letra con algo encima no se lee.
      // El de arriba queda más lejos, y con un cuerpo algo mayor se ven los dos iguales.
      impresos: ['controlador', 'de memoria'].map((texto, i) => ({
        texto,
        en: [-3.12, i * 1.6 - 0.8] as const,
        cuerpo: i === 0 ? 1.3 : 1.25,
        tinta: 'tinta' as const,
      })),
      ...ALZA.borde,
    },
  ),
  // Un arco: lo que viene de los dispositivos tiene que pasar por debajo.
  ...(['detras', 'delante'] as const).map((lado, i) =>
    bloque(
      `iommu/poste-${lado}`,
      'iommu',
      [IOMMU.x, DADO, IOMMU.z + (i * 2 - 1) * 3.4],
      [1, 2.2, 1],
      'silicio',
      { tono: 0.6, ...ALZA.borde },
    ),
  ),
  bloque('salida-pcie', 'salida-pcie', [7.7, DADO, -1], [1.8, 0.7, 14], 'silicio', {
    tono: 0.1,
    ...ALZA.borde,
    // Más arriba, taparía media tabla del arco.
    aparte: [0, 5, 0],
  }),
];

/* ---- La memoria y lo que hay escrito en ella ---- */

export const MEMORIA_Z = 15;
/** Cara de arriba de los chips: encima se dibuja lo que guardan. */
export const TAPA = 1.1;

function modulo(id: string, pieza: string, x: number, chips: number): readonly Solido[] {
  const ancho = chips * 4.2 + 1;
  return [
    bloque(id, pieza, [x, 0, MEMORIA_Z], [ancho, 0.3, 8], 'laca', { tono: 0.35, canto: 0.05 }),
    bloque(`${id}/contactos`, pieza, [x - ancho / 2 + 0.8, 0.3, MEMORIA_Z - 3.4], [0.5, 0.05, 1], 'oro', {
      canto: 0.01,
      copias: { cuantas: [Math.floor((ancho - 1) / 0.8), 1, 1], paso: [0.8, 1, 1] },
    }),
    bloque(
      `${id}/chips`,
      pieza,
      [x - ((chips - 1) * 4.2) / 2, 0.3, MEMORIA_Z + 0.6],
      [3.4, 0.7, 5],
      'resina',
      {
        copias: { cuantas: [chips, 1, 1], paso: [4.2, 1, 1] },
      },
    ),
  ];
}

export const BUFER = { x: -13, z: MEMORIA_Z + 0.6 } as const;
export const PAGINA = { x: -1.95, z: MEMORIA_Z + 0.6 } as const;
export const ANILLO = { x: 5.4, z: MEMORIA_Z + 0.6, radio: 2.5 } as const;
/** Lo que hay apuntado en la memoria se levanta entero, como una hoja de encima. */
export const DE_PAPEL = { aparte: [0, 5, 0], turno: 0.5 } as const satisfies Extra;

const MEMORIA: readonly Solido[] = [
  ...modulo('memoria', 'memoria', -5, 8),
  bloque('memoria/hilos', 'memoria', [-14.8, 0, 10], [0.3, 0.12, 1.9], 'cobre', {
    canto: 0.02,
    copias: { cuantas: [18, 1, 1], paso: [0.8, 1, 1] },
  }),
  bloque('bufer/bandeja', 'bufer', [BUFER.x, TAPA, BUFER.z], [14.4, 0.2, 3.6], 'carton', DE_PAPEL),
  bloque('anillo/plato', 'anillo', [ANILLO.x, TAPA, ANILLO.z], [7, 0.2, 7], 'carton', DE_PAPEL),
];

/* ---- Los enlaces y las tarjetas ---- */

/** Donde empiezan los enlaces, pegados al procesador, y donde acaban, en las tarjetas. */
export const ENLACE = { desde: 11, hasta: 20, paso: 0.9 } as const;
export const RED = { x: 30, z: 11 } as const;
export const GPU = { x: 36, z: -7.5 } as const;
export const ENLACE_DE_RED_Z = 6.8;

/** La placa por la que va un enlace. Los carriles van encima. */
export const pistas = (id: string, z: number, carriles: number): Solido =>
  bloque(
    `enlace/${id}`,
    'enlace',
    [(ENLACE.desde + ENLACE.hasta) / 2, 0, z],
    [ENLACE.hasta - ENLACE.desde, 0.12, carriles * ENLACE.paso + 0.5],
    'laca',
    { tono: 0.45, canto: 0.02, aparte: [0, 1.6, 0], turno: 0.7 },
  );

const TARJETA_DE_RED: readonly Solido[] = [
  bloque('tarjeta-de-red', 'tarjeta-de-red', [RED.x, 0, RED.z], [20, 0.3, 11], 'laca', {
    tono: 0.15,
    ...nombre('red', 1.5, [5.5, 4.3]),
  }),
  bloque('tarjeta-de-red/chip', 'tarjeta-de-red', [RED.x + 1.6, 0.3, RED.z - 0.6], [5, 0.8, 5], 'resina', {
    aparte: [0, 4, 0],
    turno: 0.4,
  }),
  bloque('tarjeta-de-red/boca', 'tarjeta-de-red', [RED.x + 8, 0.3, RED.z - 0.6], [4, 2.6, 4], 'aluminio'),
];

const TARJETA_GRAFICA: readonly Solido[] = [
  bloque('gpu', 'gpu', [GPU.x, 0, GPU.z], [32, 0.3, 17], 'laca', {
    tono: -0.1,
    ...nombre('gráfica', 1.5, [11, 7.3]),
  }),
  bloque('gpu/soporte', 'gpu', [GPU.x + 15.4, 0.3, GPU.z], [0.5, 2.6, 15], 'aluminio'),
  bloque('calculo-de-gpu', 'calculo-de-gpu', [GPU.x + 1.5, 0.3, GPU.z], [9, 0.6, 7], 'silicio', {
    tono: -0.4,
    aparte: [0, 5, 0],
    turno: 0.3,
  }),
];

/* ---- El otro zócalo ---- */

export const OTRO = { x: -39, z: -3 } as const;
const CONEXION = { x: -25.5, z: -3 } as const;

const OTRO_ZOCALO: readonly Solido[] = [
  bloque(
    'conexion-entre-zocalos/base',
    'conexion-entre-zocalos',
    [CONEXION.x, 0, CONEXION.z],
    [13, 0.12, 6.4],
    'laca',
    { tono: 0.45, canto: 0.02, aparte: [0, 1.6, 0], turno: 0.7 },
  ),
  bloque(
    'conexion-entre-zocalos',
    'conexion-entre-zocalos',
    [CONEXION.x, 0.12, CONEXION.z - 2.5],
    [13, 0.14, 0.4],
    'cobre',
    {
      canto: 0.02,
      copias: { cuantas: [1, 1, 7], paso: [1, 1, 0.83] },
      aparte: [0, 3.4, 0],
      turno: 0.6,
    },
  ),
  bloque('otro-procesador', 'otro-procesador', [OTRO.x, 0, OTRO.z], [14, CHIP, 16], 'laca', {
    tono: 0.25,
    ...nombre('otro procesador', 1.3, [0, 6.9]),
  }),
  bloque(
    'otro-procesador/silicio',
    'otro-procesador',
    [OTRO.x, CHIP, OTRO.z - 0.4],
    [11, DADO - CHIP, 11.6],
    'silicio',
    { tono: -0.45, aparte: [0, 2, 0], turno: 0.45 },
  ),
  bloque(
    'otro-procesador/nucleos',
    'otro-procesador',
    [OTRO.x - 3.9, DADO, OTRO.z - 3.9],
    [2.2, 0.5, 3.2],
    'silicio',
    {
      tono: 0.05,
      copias: { cuantas: [4, 1, 1], paso: [2.6, 1, 1] },
      aparte: [0, 6, 0],
      turno: 0,
    },
  ),
  bloque('otro-procesador/l3', 'otro-procesador', [OTRO.x, DADO, OTRO.z], [10, 0.8, 2.8], 'silicio', {
    tono: 0.45,
    aparte: [0, 5, 0],
    turno: 0.15,
  }),
  bloque(
    'otro-procesador/controlador',
    'otro-procesador',
    [OTRO.x, DADO, OTRO.z + 3.2],
    [10, 0.7, 2.2],
    'silicio',
    { tono: 0.25, aparte: [0, 5, 0], turno: 0.15 },
  ),
  bloque('memoria-lejana/hilos', 'memoria-lejana', [OTRO.x - 5.2, 0, 8], [0.3, 0.12, 5.9], 'cobre', {
    canto: 0.02,
    copias: { cuantas: [14, 1, 1], paso: [0.8, 1, 1] },
  }),
  ...modulo('memoria-lejana', 'memoria-lejana', OTRO.x, 3),
];

/** Todo lo que está siempre en su sitio y con la misma luz. */
export const FIJO: readonly Solido[] = [
  bloque('placa', null, [3, -0.7, 0.8], [106, 0.7, 44.2], 'laca', { tono: -0.35, canto: 0.15 }),
  ...OTRO_ZOCALO,
  ...PROCESADOR,
  ...MEMORIA,
  pistas('red', ENLACE_DE_RED_Z, 1),
  ...TARJETA_DE_RED,
  ...TARJETA_GRAFICA,
];
