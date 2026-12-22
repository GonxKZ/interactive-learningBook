/**
 * Las dos celdas, en sólidos: a la izquierda, un transistor y un condensador con su columna; a la derecha, seis
 * transistores.
 *
 * La celda de DRAM lleva las proporciones de la lámina de la memoria, de la que es una ampliación. La forma del
 * silicio, el corte por el que se ve y la disposición de los seis transistores son ilustración, y la lámina lo dice.
 *
 * El óxido llega hasta detrás del silicio, para que se vea por delante cómo pasa la línea de palabra a través de él.
 * Las motas son siempre las mismas ocho: en reposo están dentro del condensador, y al abrirse la fila salen.
 *
 * Una unidad son diez nanómetros. La línea de bit va hacia la derecha y las de palabra vienen hacia quien mira.
 */
import { suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso, SinCambio } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { DESVIO_AL_REPARTIR } from '#dominio/mundo/banco-ddr3.ts';

export interface EstadoDeCelda {
  /** Lo lleno que está el condensador, de 0 a 1. */
  readonly carga: number;
  /** Tensión de la línea de bit: 0, un 0; 0,5, a medias; 1, un 1. */
  readonly bit: number;
  /** Si la línea de palabra está arriba. */
  readonly abierta: boolean;
  /** Si está arriba la de la fila de al lado. */
  readonly vecina: boolean;
  readonly precarga: boolean;
  readonly amplifica: boolean;
  /** Dónde están las motas de carga que han salido del condensador. */
  readonly motas: 'dentro' | 'en-la-linea' | 'perdidas';
}

export const REPOSO: EstadoDeCelda = {
  carga: 1,
  bit: 0.5,
  abierta: false,
  vecina: false,
  precarga: false,
  amplifica: false,
  motas: 'dentro',
};

/** La tensión a la que se quedan los dos cuando se juntan y la línea estaba a la mitad, como en el banco. */
export const repartir = (carga: number): number => 0.5 + (2 * carga - 1) * DESVIO_AL_REPARTIR;

const juntos = (carga: number): Partial<EstadoDeCelda> => ({
  abierta: true,
  carga: repartir(carga),
  bit: repartir(carga),
});

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  leer: [
    { ...REPOSO, precarga: true },
    { ...REPOSO, abierta: true },
    { ...REPOSO, ...juntos(1), motas: 'en-la-linea' },
    { ...REPOSO, ...juntos(1), motas: 'en-la-linea' },
    { ...REPOSO, ...juntos(1), bit: 1, amplifica: true, motas: 'en-la-linea' },
    { ...REPOSO, abierta: true, bit: 1, amplifica: true },
    { ...REPOSO, bit: 1, amplifica: true },
  ],
  vaciarse: [
    REPOSO,
    { ...REPOSO, carga: 0.7, motas: 'perdidas' },
    { ...REPOSO, abierta: true, bit: 1, amplifica: true },
    { ...REPOSO, abierta: true, carga: 0, bit: 0, amplifica: true, motas: 'perdidas' },
  ],
  comparar: [REPOSO, REPOSO, REPOSO, REPOSO],
  golpear: [
    REPOSO,
    { ...REPOSO, carga: 0.85, vecina: true },
    { ...REPOSO, carga: 0.35, vecina: true, motas: 'perdidas' },
    { ...REPOSO, abierta: true, carga: 0, bit: 0, amplifica: true, motas: 'perdidas' },
  ],
} as const satisfies Readonly<Record<string, readonly EstadoDeCelda[]>>;

export const estadoDelPaso = ((recorrido, paso) => {
  const pasos: readonly EstadoDeCelda[] = PASOS[suRecorrido(PASOS, recorrido)];
  return pasos[paso] ?? REPOSO;
}) satisfies EstadoDelPaso<EstadoDeCelda>;

export const SIN_CAMBIO: SinCambio = {
  comparar:
    'Se comparan las piezas de las dos celdas en reposo. No ocurre nada en ellas, solo se cuenta para qué está cada una.',
};

/* ---- La celda de un transistor ---- */

/** Centro del condensador. Todo lo demás de la columna se mide desde la puerta, que está en `PUERTA`. */
const PUERTA = -34;
const VASO = { x: PUERTA - 4, base: 9, alto: 34, ancho: 6.3, pared: 0.55 } as const;
const VECINA = PUERTA + 7.5;
const FONDO_DEL_AISLANTE = -10;
const FONDO_DE_ZANJA = -6.4;
const SUELO = -15;
/** La línea de bit pasa por detrás del silicio, y así no lo tapa. */
const LINEA_Z = -4.2;
const BANCADA = { precarga: -2, amplificador: 26 } as const;

const caja = (
  id: string,
  pieza: string | null,
  en: V3,
  mide: V3,
  material: Material,
  mas: Partial<Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'impresos' | 'canto' | 'corta'>> = {},
): Solido => ({ id, ...(pieza === null ? {} : { pieza }), forma: 'caja', en, mide, material, ...mas });

/** Un trozo de silicio de la isla, entre dos distancias a la puerta y desde el fondo del aislante. */
const isla = (
  id: string,
  pieza: string | null,
  desde: number,
  hasta: number,
  alto: number,
  tono: number,
  aparte: V3,
): Solido =>
  caja(
    `isla/${id}`,
    pieza,
    [PUERTA + (desde + hasta) / 2, FONDO_DEL_AISLANTE, 0],
    [hasta - desde, alto, 4.4],
    'silicio',
    { tono, aparte, turno: 0.7 },
  );

const SUELO_DE_LA_CELDA: readonly Solido[] = [
  caja('oblea', 'celda-de-uno', [-8, SUELO, 0], [92, FONDO_DEL_AISLANTE - SUELO, 18], 'silicio', {
    tono: -0.45,
    aparte: [0, -7, 0],
    turno: 1,
    canto: 0.3,
    impresos: [{ texto: 'un transistor y un condensador', en: [2, 7.6], cuerpo: 1.9, tinta: 'claro' }],
  }),
  // Con una zanja por cada línea de palabra, que sigue hacia atrás por toda la fila.
  ...(
    [
      ['fondo', -54, 13.6, FONDO_DEL_AISLANTE, FONDO_DE_ZANJA],
      ['izquierda', -54, PUERTA - 0.95, FONDO_DE_ZANJA, 0],
      ['medio', PUERTA + 0.95, VECINA - 0.95, FONDO_DE_ZANJA, 0],
      ['derecha', VECINA + 0.95, 13.6, FONDO_DE_ZANJA, 0],
    ] as const
  ).map(([trozo, desde, hasta, abajo, arriba]) =>
    caja(
      `aislante/${trozo}`,
      'celda-de-uno',
      [(desde + hasta) / 2, abajo, -5.6],
      [hasta - desde, arriba - abajo, 6.8],
      'oxido',
      { aparte: [0, -4, -5], turno: 0.9, canto: 0.05 },
    ),
  ),
  isla('lado-del-condensador', 'transistor', -6.6, -1.35, 10, 0.3, [-3, -3, 0]),
  isla('canal', 'transistor', -1.35, 1.35, 3.3, 0, [0, -3, 0]),
  isla('lado-de-la-linea', 'transistor', 1.35, 6.15, 10, 0.3, [3, -3, 0]),
  isla('canal-vecino', null, 6.15, 8.85, 3.3, 0, [6, -3, 0]),
  isla('lado-del-vecino', null, 8.85, 13.4, 10, 0.3, [9, -3, 0]),
  ...[PUERTA, VECINA].flatMap((x, i): Solido[] => {
    const pieza = i === 0 ? { pieza: 'transistor' } : {};
    const aparte: V3 = [i * 6, 0, 8];
    return [
      ...[-1.15, 1.15].map((dx): Solido => ({
        ...pieza,
        id: `aislante-de-puerta/${String(i)}/${dx < 0 ? 'izquierda' : 'derecha'}`,
        forma: 'caja',
        en: [x + dx, -6.7, 0],
        mide: [0.4, 6.7, 4.4],
        material: 'oxido',
        aparte,
        turno: 0.55,
      })),
      {
        ...pieza,
        id: `aislante-de-puerta/${String(i)}/fondo`,
        forma: 'caja',
        en: [x, -6.7, 0],
        mide: [1.9, 0.3, 4.4],
        material: 'oxido',
        aparte,
        turno: 0.55,
      },
    ];
  }),
];

const palabra = (id: string, x: number, luz: number, aparte: V3): Solido =>
  caja(id, id, [x, FONDO_DE_ZANJA, 0], [1.9, 5, 18], 'tungsteno', { luz, aparte, turno: 0.4, canto: 0.25 });

/** El pie, y alrededor del vaso su aislante y la otra placa. Al despiezarlo salen uno al lado del otro. */
function condensador(carga: number): readonly Solido[] {
  const comun = { pieza: 'condensador', forma: 'vaso', corta: 'siempre' } as const;
  const { x, base, alto, ancho, pared } = VASO;
  return [
    {
      id: 'condensador/pie',
      pieza: 'condensador',
      forma: 'cilindro',
      en: [x, 0, 0],
      mide: [3, base - 1.1, 3],
      material: 'tungsteno',
      aparte: [0, 4, 0],
      turno: 0.2,
    },
    {
      ...comun,
      id: 'condensador/placa',
      en: [x, base - 1.1, 0],
      mide: [ancho + 3.2, alto - 1, ancho + 3.2],
      pared: 1,
      material: 'electrodo',
      tono: -0.35,
      aparte: [-18.5, 8, 0],
      turno: 0,
    },
    {
      ...comun,
      id: 'condensador/aislante',
      en: [x, base - 0.55, 0],
      mide: [ancho + 1.1, alto - 0.2, ancho + 1.1],
      pared: 0.5,
      material: 'oxido',
      aparte: [-8.8, 8, 0],
      turno: 0.1,
    },
    {
      ...comun,
      id: 'condensador/vaso',
      en: [x, base, 0],
      mide: [ancho, alto, ancho],
      pared,
      material: 'electrodo',
      tono: 0.3,
      lleno: carga,
      aparte: [0, 8, 0],
      turno: 0.2,
    },
  ];
}

const MOTAS = 8;

function motas({ motas: donde, carga }: EstadoDeCelda): readonly Solido[] {
  return Array.from({ length: MOTAS }, (_, i): Solido => {
    const sitios: Readonly<Record<EstadoDeCelda['motas'], V3>> = {
      // Por debajo del nivel, para que solo se vean cuando salen.
      dentro: [VASO.x, VASO.base + 1 + ((VASO.alto - 4) * carga * i) / MOTAS, -1.2],
      'en-la-linea': [PUERTA + 7 + i * 6.4, 6, LINEA_Z],
      perdidas: [PUERTA - 5.4 + (i % 4) * 1.3, FONDO_DEL_AISLANTE + 1.2 + Math.floor(i / 4) * 2.4, 2.4],
    };
    return {
      id: `mota-${String(i)}`,
      pieza: 'condensador',
      forma: 'esfera',
      en: sitios[donde],
      mide: donde === 'dentro' ? [0.6, 0.6, 0.6] : [1.3, 1.3, 1.3],
      material: 'dato',
      luz: 1,
      ...(donde === 'dentro' ? { aparte: [0, 8, 0] as const, turno: 0.2 } : {}),
    };
  });
}

/** La línea sigue hacia los dos lados, con más celdas colgadas de las que caben aquí. */
const lineaDeBit = (bit: number): readonly Solido[] => [
  caja('linea-de-bit', 'linea-de-bit', [-8, 2.6, LINEA_Z], [76, 3.2, 1.9], 'cobre', {
    luz: bit,
    canto: 0.3,
    aparte: [0, 6, -4],
    turno: 0.3,
  }),
  caja('linea-de-bit/bajada', 'linea-de-bit', [PUERTA + 3.75, 0, -1.7], [1.9, 2.6, 6.9], 'tungsteno', {
    luz: bit,
    aparte: [0, 3, -2],
    turno: 0.35,
  }),
];

/** Sube desde lo que hay delante del óxido y llega a la línea de bit, que pasa por detrás. */
function subida(
  pieza: string,
  x: number,
  z: number,
  desde: number,
  luz: number,
  aparte: V3,
  turno: number,
): readonly Solido[] {
  const detras = LINEA_Z + 0.95;
  const delante = z + 0.8;
  return [
    caja(`${pieza}/subida`, pieza, [x, desde, z], [1.6, 2.6 - desde, 1.6], 'tungsteno', {
      luz,
      aparte,
      turno,
    }),
    caja(
      `${pieza}/puente`,
      pieza,
      [x, 2.6, (detras + delante) / 2],
      [1.6, 1.6, delante - detras],
      'tungsteno',
      {
        luz,
        aparte,
        turno,
      },
    ),
  ];
}

/** Un transistor tumbado: dos orillas de silicio y una puerta que cruza por encima. */
function plano(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  largo: number,
  luz: number,
  aparte: V3,
  turno: number,
): readonly Solido[] {
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `${id}/${lado < 0 ? 'izquierda' : 'derecha'}`,
        pieza,
        [x + lado * 2.7, y, z],
        [3, 1.2, largo],
        'silicio',
        { tono: 0.3, aparte, turno },
      ),
    ),
    caja(`${id}/canal`, pieza, [x, y, z], [2.4, 1, largo], 'silicio', { aparte, turno }),
    caja(`${id}/aislante`, pieza, [x, y + 1, z], [2, 0.4, largo], 'oxido', { aparte, turno }),
    caja(`${id}/puerta`, pieza, [x, y + 1.4, z], [2, 2.2, largo + 2.4], 'electrodo', {
      luz,
      tono: 0.2,
      aparte,
      turno,
    }),
  ];
}

const precarga = (encendida: boolean): readonly Solido[] => {
  const aparte: V3 = [0, 9, 3];
  const x = BANCADA.precarga;
  return [
    ...plano('precarga', 'precarga', [x, FONDO_DEL_AISLANTE, 2.6], 5, encendida ? 1 : 0, aparte, 0.6),
    ...subida('precarga', x - 2.7, -0.6, FONDO_DEL_AISLANTE + 1.2, encendida ? 0.5 : 0, aparte, 0.6),
    caja(
      'precarga/media-tension',
      'precarga',
      [x + 5.4, FONDO_DEL_AISLANTE + 1.2, 2.6],
      [7.4, 1.4, 4.4],
      'cobre',
      {
        luz: 0.5,
        aparte,
        turno: 0.6,
        impresos: [{ texto: '½', en: [1.2, 0], cuerpo: 3 }],
      },
    ),
  ];
};

/** Dos inversores cruzados. `alto` es cuánto tiene la salida del de la izquierda, y el otro tiene el resto. */
function cruzados(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  separacion: number,
  alto: number | null,
  aparte: V3,
  turno: number,
): readonly Solido[] {
  const izquierda = x - separacion / 2;
  const derecha = x + separacion / 2;
  const [suya, contraria] = alto === null ? [0, 0] : [alto, 1 - alto];
  const inversor = (lado: string, cx: number, entrada: number, salida: number): readonly Solido[] => [
    ...plano(`${id}/${lado}/arriba`, pieza, [cx, y, z - 3.6], 4.4, entrada, aparte, turno),
    ...plano(`${id}/${lado}/abajo`, pieza, [cx, y, z + 3.6], 4.4, entrada, aparte, turno),
    caja(`${id}/${lado}/salida`, pieza, [cx + (cx < x ? 2.7 : -2.7), y + 1.2, z], [1.6, 3.4, 9], 'cobre', {
      luz: salida,
      aparte,
      turno,
    }),
  ];
  const cable = (lado: string, desde: V3, hasta: V3, luz: number): Solido => ({
    id: `${id}/cable-${lado}`,
    pieza,
    forma: 'hilo',
    en: desde,
    hasta,
    radio: 0.45,
    arco: 3.4,
    material: 'cobre',
    luz,
    aparte,
    turno,
  });
  return [
    ...inversor('izquierdo', izquierda, contraria, suya),
    ...inversor('derecho', derecha, suya, contraria),
    cable('ida', [izquierda + 2.7, y + 4.6, z - 2], [derecha, y + 3.6, z - 1], suya),
    cable('vuelta', [derecha - 2.7, y + 4.6, z + 2], [izquierda, y + 3.6, z + 1], contraria),
  ];
}

function amplificador({ amplifica, bit }: EstadoDeCelda): readonly Solido[] {
  const aparte: V3 = [0, 11, 3];
  const x = BANCADA.amplificador;
  return [
    ...cruzados(
      'amplificador',
      'amplificador',
      [x, FONDO_DEL_AISLANTE, 2.6],
      14,
      amplifica ? bit : null,
      aparte,
      0.5,
    ),
    ...subida('amplificador', x - 4.3, -1.1, FONDO_DEL_AISLANTE + 4.6, bit, aparte, 0.5),
  ];
}

/* ---- La celda de seis transistores. Guarda un 1, y no hay que hacer nada para que siga ahí ---- */

const SEIS = 74;
const SUELO_DE_SEIS = -6;

const CELDA_DE_SEIS: readonly Solido[] = [
  caja('oblea-de-seis', 'celda-de-seis', [SEIS, SUELO, 0], [54, SUELO_DE_SEIS - SUELO, 34], 'silicio', {
    tono: -0.45,
    aparte: [0, -7, 0],
    turno: 1,
    canto: 0.3,
    impresos: [{ texto: 'seis transistores', en: [0, 14], cuerpo: 2.3, tinta: 'claro' }],
  }),
  ...cruzados('anillo', 'anillo', [SEIS, SUELO_DE_SEIS, -2], 16, 1, [0, 12, 0], 0.4),
  ...[-1, 1].flatMap((lado): Solido[] => {
    const id = lado < 0 ? 'accesos/izquierdo' : 'accesos/derecho';
    const x = SEIS + lado * 19.5;
    const aparte: V3 = [lado * 7, 6, 4];
    return [
      ...plano(id, 'accesos', [x, SUELO_DE_SEIS, -2], 6, 0, aparte, 0.5),
      caja(`${id}/al-anillo`, 'accesos', [x - lado * 7, SUELO_DE_SEIS + 0.2, -2], [5.6, 1, 1.6], 'cobre', {
        luz: lado < 0 ? 1 : 0,
        aparte: [lado * 3.5, 3, 2],
        turno: 0.5,
      }),
      caja(
        `linea-de-bit-de-seis/${id}`,
        'celda-de-seis',
        [x + lado * 5.1, SUELO_DE_SEIS, -1],
        [1.6, 3, 30],
        'cobre',
        {
          aparte: [lado * 9, 0, 0],
          turno: 0.7,
        },
      ),
    ];
  }),
  caja('linea-de-palabra-de-seis', 'celda-de-seis', [SEIS, SUELO_DE_SEIS, 9.4], [44, 2.4, 1.9], 'tungsteno', {
    aparte: [0, 0, 6],
    turno: 0.7,
  }),
];

export function montaje(estado: EstadoDeCelda): Montaje {
  return {
    metros: 1e-8,
    pose: { mira: [19, 10, 0], distancia: 208, grados: -16, altura: 28 },
    corte: { grados: 90, pasaPor: [VASO.x, 0, 0], recorrido: 8, parte: 0.5 },
    solidos: [
      ...SUELO_DE_LA_CELDA,
      ...CELDA_DE_SEIS,
      ...condensador(estado.carga),
      ...motas(estado),
      palabra('linea-de-palabra', PUERTA, estado.abierta ? 1 : 0, [0, 0, 16]),
      palabra('linea-vecina', VECINA, estado.vecina ? 1 : 0, [6, 0, 16]),
      ...lineaDeBit(estado.bit),
      ...precarga(estado.precarga),
      ...amplificador(estado),
    ],
  };
}
