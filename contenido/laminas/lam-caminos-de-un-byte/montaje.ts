/**
 * Los caminos de un byte, en sólidos: una placa con dos procesadores, su memoria y dos tarjetas.
 *
 * Las tarjetas y los módulos van tumbados para ver lo que llevan, y lo que hay dentro de cada chip está ampliado.
 * La lámina lo dice. La línea que viaja es siempre el mismo sólido, `linea`, y va de una pieza a otra.
 *
 * Una unidad es, más o menos, un centímetro. La placa tiene su cara de arriba en y = 0.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Sitio =
  | 'bufer'
  | 'controlador-de-memoria'
  | 'red-del-chip'
  | 'cache-compartida'
  | 'caches-propias'
  | 'nucleo'
  | 'bufer-de-escritura'
  | 'iommu'
  | 'delante-de-la-iommu'
  | 'enlace'
  | 'dma-de-red'
  | 'memoria-de-gpu'
  | 'calculo-de-gpu'
  | 'conexion-entre-zocalos'
  | 'otro-procesador'
  | 'memoria-lejana'
  | 'pagina-ajena';

export interface EstadoDeCaminos {
  /** Dónde está la línea de 64 bytes que se sigue. */
  readonly linea: Sitio | null;
  /** Si el búfer de la memoria tiene ya los datos. */
  readonly lleno: boolean;
  /** A dónde lleva la ficha que usa la tarjeta de red. */
  readonly ficha: 'libre' | 'al-bufer' | 'terminada' | 'a-otra-pagina';
  /** Si el procesador acaba de escribir en los registros de la tarjeta. */
  readonly timbre: boolean;
  /** Si el aviso ha llegado al núcleo. */
  readonly aviso: boolean;
  /** Si la gráfica tiene su copia. */
  readonly copiado: boolean;
}

export const REPOSO: EstadoDeCaminos = {
  linea: null,
  lleno: true,
  ficha: 'libre',
  timbre: false,
  aviso: false,
  copiado: false,
};
const RECIBIR: EstadoDeCaminos = { ...REPOSO, lleno: false, ficha: 'al-bufer' };
const EQUIVOCADA: EstadoDeCaminos = { ...REPOSO, lleno: false, ficha: 'a-otra-pagina' };

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'copiar-con-el-nucleo': [
    { ...REPOSO, linea: 'bufer' },
    { ...REPOSO, linea: 'controlador-de-memoria' },
    { ...REPOSO, linea: 'caches-propias' },
    { ...REPOSO, linea: 'cache-compartida' },
    { ...REPOSO, linea: 'bufer-de-escritura' },
  ],
  'recibir-un-paquete': [
    { ...RECIBIR, ficha: 'libre' },
    RECIBIR,
    { ...RECIBIR, timbre: true },
    { ...RECIBIR, linea: 'dma-de-red' },
    { ...RECIBIR, linea: 'iommu' },
    { ...RECIBIR, linea: 'bufer', lleno: true },
    { ...RECIBIR, lleno: true, ficha: 'terminada', aviso: true },
    { ...RECIBIR, linea: 'nucleo', lleno: true, ficha: 'terminada' },
  ],
  'llevar-a-la-gpu': [
    { ...REPOSO, linea: 'bufer' },
    { ...REPOSO, linea: 'nucleo' },
    { ...REPOSO, linea: 'bufer' },
    { ...REPOSO, linea: 'enlace' },
    { ...REPOSO, linea: 'memoria-de-gpu', copiado: true },
    { ...REPOSO, linea: 'calculo-de-gpu', copiado: true },
  ],
  'leer-lejos': [
    { ...REPOSO, linea: 'nucleo' },
    { ...REPOSO, linea: 'red-del-chip' },
    { ...REPOSO, linea: 'conexion-entre-zocalos' },
    { ...REPOSO, linea: 'otro-procesador' },
    { ...REPOSO, linea: 'memoria-lejana' },
    { ...REPOSO, linea: 'nucleo' },
  ],
  'direccion-equivocada': [
    EQUIVOCADA,
    { ...EQUIVOCADA, linea: 'dma-de-red' },
    { ...EQUIVOCADA, linea: 'delante-de-la-iommu' },
    { ...EQUIVOCADA, linea: 'pagina-ajena' },
  ],
} as const satisfies Readonly<Record<string, readonly EstadoDeCaminos[]>>;

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<EstadoDeCaminos>(
    PASOS[suRecorrido(PASOS, recorrido)],
    paso,
  )) satisfies EstadoDelPaso<EstadoDeCaminos>;

type Extra = Partial<
  Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'impresos' | 'canto' | 'copias' | 'giro'>
>;

const caja = (
  id: string,
  pieza: string | null,
  en: V3,
  mide: V3,
  material: Material,
  mas: Extra = {},
): Solido => ({ id, ...(pieza === null ? {} : { pieza }), forma: 'caja', en, mide, material, ...mas });

const letra = (
  texto: string,
  z: number,
  cuerpo: number,
  tinta: 'tinta' | 'claro' = 'claro',
  x = 0,
): Extra => ({ impresos: [{ texto, en: [x, z], cuerpo, tinta }] });

/* ---- El procesador ---- */

const CHIP = 0.8;
/** Cara de arriba del silicio: encima va todo lo que hay dentro del procesador. */
const DADO = 1.5;
const NUCLEOS_X = [-14, -9, -4, 1] as const;
const NUCLEO = { x: NUCLEOS_X[3], z: -9.6 } as const;
const L3 = { x: -6.5, z: -2.6 } as const;
const IOMMU = { x: 5.6, z: -1 } as const;

/** Lo de dentro del procesador se levanta por capas: primero los núcleos, y al final el silicio. */
const ALZA = {
  nucleos: { aparte: [0, 9, 0], turno: 0 },
  l3: { aparte: [0, 6.5, 0], turno: 0.15 },
  red: { aparte: [0, 4, 0], turno: 0.3 },
  borde: { aparte: [0, 6.5, 0], turno: 0.15 },
  dado: { aparte: [0, 2, 0], turno: 0.45 },
} as const satisfies Readonly<Record<string, Extra>>;

const PROCESADOR: readonly Solido[] = [
  caja('procesador', 'procesador', [-4, 0, -3], [30, CHIP, 24], 'laca', {
    tono: 0.25,
    ...letra('procesador', 10.9, 1.5),
  }),
  caja('procesador/silicio', 'procesador', [-4, CHIP, -3], [26, DADO - CHIP, 20], 'silicio', {
    tono: -0.45,
    ...ALZA.dado,
  }),
  ...NUCLEOS_X.slice(0, 3).flatMap((x, i): Solido[] => [
    caja(`otro-nucleo-${String(i)}`, 'procesador', [x, DADO, NUCLEO.z], [4.4, 0.5, 5.6], 'silicio', {
      tono: 0.05,
      ...ALZA.nucleos,
    }),
    caja(
      `otro-nucleo-${String(i)}/caches`,
      'procesador',
      [x, DADO + 0.5, NUCLEO.z + 1.7],
      [3.6, 0.3, 1.7],
      'silicio',
      {
        tono: 0.35,
        ...ALZA.nucleos,
      },
    ),
  ]),
  caja('nucleo', 'nucleo', [NUCLEO.x, DADO, NUCLEO.z], [4.4, 0.5, 5.6], 'silicio', {
    tono: 0.3,
    ...ALZA.nucleos,
  }),
  caja('nucleo/unidades', 'nucleo', [NUCLEO.x, DADO + 0.5, NUCLEO.z - 0.35], [3.6, 0.5, 1.6], 'silicio', {
    tono: 0.1,
    ...ALZA.nucleos,
  }),
  caja(
    'caches-propias/l2',
    'caches-propias',
    [NUCLEO.x + 0.7, DADO + 0.5, NUCLEO.z + 1.7],
    [2.2, 0.7, 1.7],
    'silicio',
    {
      tono: 0.55,
      ...letra('L2', 0, 0.9, 'tinta'),
      aparte: [0, 11.5, 0],
      turno: 0,
    },
  ),
  caja(
    'caches-propias/l1',
    'caches-propias',
    [NUCLEO.x - 1.2, DADO + 0.5, NUCLEO.z + 1.7],
    [1.2, 0.7, 1.7],
    'silicio',
    {
      tono: 0.7,
      ...letra('L1', 0, 0.75, 'tinta'),
      aparte: [0, 11.5, 0],
      turno: 0,
    },
  ),
  caja(
    'bufer-de-escritura',
    'bufer-de-escritura',
    [NUCLEO.x - 1.54, DADO + 0.5, NUCLEO.z - 2],
    [0.32, 0.6, 1.1],
    'silicio',
    {
      tono: 0.6,
      copias: { cuantas: [8, 1, 1], paso: [0.44, 1, 1] },
      aparte: [0, 11.5, 0],
      turno: 0,
    },
  ),
  caja('cache-compartida', 'cache-compartida', [L3.x - 6.75, DADO, L3.z], [4.2, 0.8, 4], 'silicio', {
    tono: 0.45,
    copias: { cuantas: [4, 1, 1], paso: [4.5, 1, 1] },
    ...ALZA.l3,
  }),
  // El anillo pasa por debajo de los núcleos y por encima de la L3, y une los dos lados.
  ...(
    [
      ['arriba', [L3.x, DADO, -5.7], [20.6, 0.35, 0.8]],
      ['abajo', [L3.x, DADO, 0.5], [20.6, 0.35, 0.8]],
      ['izquierda', [L3.x - 9.9, DADO, -2.6], [0.8, 0.35, 5.4]],
      ['derecha', [L3.x + 9.9, DADO, -2.6], [0.8, 0.35, 5.4]],
    ] as const
  ).map(([lado, en, mide]) => caja(`red-del-chip/${lado}`, 'red-del-chip', en, mide, 'cobre', ALZA.red)),
  caja('controlador-de-memoria', 'controlador-de-memoria', [-8, DADO, 3.6], [15, 0.7, 3.4], 'silicio', {
    tono: 0.25,
    ...letra('controlador de memoria', 0, 1.1, 'tinta'),
    ...ALZA.borde,
  }),
  // Un arco: lo que viene de los dispositivos tiene que pasar por debajo.
  ...[-1, 1].map((lado) =>
    caja(
      `iommu/poste-${lado < 0 ? 'detras' : 'delante'}`,
      'iommu',
      [IOMMU.x, DADO, IOMMU.z + lado * 3.4],
      [1, 2.2, 1],
      'silicio',
      {
        tono: 0.6,
        ...ALZA.borde,
      },
    ),
  ),
  caja('iommu/dintel', 'iommu', [IOMMU.x, DADO + 2.2, IOMMU.z], [1, 0.7, 7.8], 'silicio', {
    tono: 0.6,
    ...ALZA.borde,
  }),
  caja('salida-pcie', 'salida-pcie', [7.7, DADO, -1], [1.8, 0.7, 14], 'silicio', {
    tono: 0.1,
    ...ALZA.borde,
  }),
];

/* ---- La memoria y lo que hay escrito en ella ---- */

const MEMORIA_Z = 17;
const TAPA = 1.1;

function modulo(
  id: string,
  pieza: string,
  [x, z]: readonly [number, number],
  chips: number,
): readonly Solido[] {
  const ancho = chips * 4.2 + 1;
  const primero = x - ((chips - 1) * 4.2) / 2;
  return [
    caja(id, pieza, [x, 0, z], [ancho, 0.3, 8], 'laca', { tono: 0.35, canto: 0.05 }),
    caja(`${id}/contactos`, pieza, [x - ancho / 2 + 0.8, 0.3, z - 3.4], [0.5, 0.05, 1], 'oro', {
      canto: 0.01,
      copias: { cuantas: [Math.floor((ancho - 1) / 0.8), 1, 1], paso: [0.8, 1, 1] },
    }),
    caja(`${id}/chips`, pieza, [primero, 0.3, z + 0.6], [3.4, 0.7, 5], 'resina', {
      copias: { cuantas: [chips, 1, 1], paso: [4.2, 1, 1] },
    }),
  ];
}

const LINEAS = 8;
const BUFER = { x: -13, z: MEMORIA_Z + 0.6 } as const;
const ANILLO = { x: 5.4, z: MEMORIA_Z + 0.6, radio: 2.5 } as const;
const PAGINA_AJENA: V3 = [-3.2, TAPA + 1.8, MEMORIA_Z + 0.6];
const DE_PAPEL = { aparte: [0, 5, 0], turno: 0.5 } as const satisfies Extra;

const MEMORIA: readonly Solido[] = [
  ...modulo('memoria', 'memoria', [-5, MEMORIA_Z], 8),
  caja('memoria/hilos', 'memoria', [-14.8, 0, 11.2], [0.3, 0.12, 3.6], 'cobre', {
    canto: 0.02,
    copias: { cuantas: [18, 1, 1], paso: [0.8, 1, 1] },
  }),
  caja('pagina-ajena', 'memoria', [PAGINA_AJENA[0], TAPA, PAGINA_AJENA[2]], [3.6, 0.2, 3.6], 'papel', {
    tono: -0.3,
    ...letra('ya no es tuyo', 0, 0.5, 'tinta'),
    ...DE_PAPEL,
  }),
  caja('bufer/bandeja', 'bufer', [BUFER.x, TAPA, BUFER.z], [14.4, 0.2, 3.6], 'carton', DE_PAPEL),
  caja('anillo/plato', 'anillo', [ANILLO.x, TAPA, ANILLO.z], [7, 0.2, 7], 'carton', DE_PAPEL),
];

const LLENAS = new Uint8Array(LINEAS).fill(230);
const VACIAS = new Uint8Array(LINEAS);

const bufer = (lleno: boolean): Solido =>
  caja('bufer/lineas', 'bufer', [BUFER.x - 6.125, TAPA + 0.2, BUFER.z], [1.5, 0.5, 2.8], 'papel', {
    copias: {
      cuantas: [LINEAS, 1, 1],
      paso: [1.75, 1, 1],
      luces: lleno ? LLENAS : VACIAS,
      edicion: lleno ? 1 : 0,
    },
    ...DE_PAPEL,
  });

/** Las fichas, en círculo. La primera es la que está usando la tarjeta. */
function anillo(ficha: EstadoDeCaminos['ficha']): readonly Solido[] {
  const enUso = ficha !== 'libre';
  const destino: V3 =
    ficha === 'a-otra-pagina'
      ? [PAGINA_AJENA[0], TAPA + 0.3, PAGINA_AJENA[2] - 1]
      : [BUFER.x + 6.125, TAPA + 0.7, BUFER.z - 0.8];
  return [
    ...Array.from({ length: LINEAS }, (_, i): Solido => {
      const grados = 180 + (i * 360) / LINEAS;
      const angulo = (grados * Math.PI) / 180;
      return caja(
        `anillo/ficha-${String(i)}`,
        'anillo',
        [ANILLO.x + Math.cos(angulo) * ANILLO.radio, TAPA + 0.2, ANILLO.z + Math.sin(angulo) * ANILLO.radio],
        [1.5, i === 0 && enUso ? 0.8 : 0.3, 1.1],
        'papel',
        {
          giro: [0, -grados, 0],
          tono: i === 0 && enUso ? 0.6 : 0,
          ...(i === 0 ? { luz: ficha === 'terminada' ? 1 : 0 } : {}),
          ...DE_PAPEL,
        },
      );
    }),
    ...(enUso
      ? [
          {
            id: 'anillo/hilo',
            pieza: 'anillo',
            forma: 'hilo',
            en: [ANILLO.x - ANILLO.radio, TAPA + 1, ANILLO.z],
            hasta: destino,
            radio: 0.1,
            arco: 2.4,
            material: 'papel',
            tono: 0.4,
            ...DE_PAPEL,
          } as const,
        ]
      : []),
  ];
}

/* ---- Los enlaces y las tarjetas ---- */

const enlace = (id: string, z: number, carriles: number, hasta: number): readonly Solido[] => {
  const largo = hasta - 11;
  const paso = 0.9;
  return [
    caja(`enlace/${id}`, 'enlace', [11 + largo / 2, 0, z], [largo, 0.12, carriles * paso + 0.5], 'laca', {
      tono: 0.45,
      canto: 0.02,
      aparte: [0, 1.6, 0],
      turno: 0.7,
    }),
    // De cada carril, un par va y el otro vuelve.
    ...(['ida', 'vuelta'] as const).map((sentido, i) =>
      caja(
        `carril/${id}/${sentido}`,
        'carril',
        [11 + largo / 2, 0.12, z - ((carriles - 1) * paso) / 2 + (i - 0.5) * 0.36],
        [largo, 0.12, 0.2],
        'cobre',
        {
          tono: i === 0 ? 0.2 : -0.2,
          canto: 0.02,
          copias: { cuantas: [1, 1, carriles], paso: [1, 1, paso] },
          aparte: [0, 3.4, 0],
          turno: 0.6,
        },
      ),
    ),
  ];
};

const RED = { x: 30, z: 11 } as const;
const GPU = { x: 36, z: -7.5 } as const;

/** Ocho carriles hasta la gráfica y uno hasta la red, como en el ordenador del libro. */
const ENLACES: readonly Solido[] = [...enlace('gpu', GPU.z, 8, 20), ...enlace('red', 6.8, 1, 20)];

const TARJETA_DE_RED: readonly Solido[] = [
  caja('tarjeta-de-red', 'tarjeta-de-red', [RED.x, 0, RED.z], [20, 0.3, 11], 'laca', {
    tono: 0.15,
    ...letra('red', 4.4, 1.5, 'claro', 6),
  }),
  caja('tarjeta-de-red/chip', 'tarjeta-de-red', [RED.x + 1.6, 0.3, RED.z - 0.6], [5, 0.8, 5], 'resina', {
    aparte: [0, 4, 0],
    turno: 0.4,
  }),
  caja('tarjeta-de-red/boca', 'tarjeta-de-red', [RED.x + 8, 0.3, RED.z - 0.6], [4, 2.6, 4], 'aluminio'),
  caja('dma-de-red', 'dma-de-red', [RED.x - 5.6, 0.3, RED.z - 2.4], [4.4, 0.9, 3.6], 'silicio', {
    tono: 0.2,
    ...letra('DMA', 0, 1.2, 'tinta'),
    aparte: [0, 5, 0],
    turno: 0.2,
  }),
];

const registros = (timbre: boolean): Solido =>
  caja('registros-de-red', 'registros-de-red', [RED.x - 7.1, 0.3, RED.z + 2.6], [0.8, 0.8, 1.8], 'silicio', {
    tono: 0.45,
    luz: timbre ? 1 : 0,
    copias: { cuantas: [4, 1, 1], paso: [1, 1, 1] },
    aparte: [0, 4, 0],
    turno: 0.3,
  });

const aviso = (enElNucleo: boolean): Solido =>
  caja(
    'aviso',
    'aviso',
    enElNucleo ? [NUCLEO.x, DADO + 3, NUCLEO.z + 1] : [RED.x + 0.8, 0.3, RED.z + 3.6],
    [2.6, 0.2, 1.6],
    'papel',
    {
      giro: [enElNucleo ? 90 : 0, 0, 0],
      luz: enElNucleo ? 1 : 0,
      tono: 0.5,
      ...letra('ya está', 0, 0.6, 'tinta'),
      ...(enElNucleo ? { aparte: [0, 9, 0], turno: 0 } : { aparte: [0, 5, 0], turno: 0.3 }),
    },
  );

const TARJETA_GRAFICA: readonly Solido[] = [
  caja('gpu', 'gpu', [GPU.x, 0, GPU.z], [32, 0.3, 17], 'laca', {
    tono: -0.1,
    ...letra('tarjeta gráfica', 7.2, 1.5, 'claro', -9.5),
  }),
  caja('gpu/soporte', 'gpu', [GPU.x + 15.4, 0.3, GPU.z], [0.5, 2.6, 15], 'aluminio'),
  caja('dma-de-gpu', 'dma-de-gpu', [GPU.x - 12.4, 0.3, GPU.z], [4.4, 0.9, 5.4], 'silicio', {
    tono: 0.2,
    ...letra('copia', 0, 1.2, 'tinta'),
    aparte: [0, 5, 0],
    turno: 0.2,
  }),
  caja('calculo-de-gpu', 'calculo-de-gpu', [GPU.x + 1.5, 0.3, GPU.z], [9, 0.6, 7], 'silicio', {
    tono: -0.4,
    aparte: [0, 5, 0],
    turno: 0.3,
  }),
];

const unidades = (trabajan: boolean): Solido =>
  caja(
    'calculo-de-gpu/unidades',
    'calculo-de-gpu',
    [GPU.x - 2.24, 0.9, GPU.z - 2.73],
    [0.5, 0.25, 0.6],
    'silicio',
    {
      tono: 0.5,
      luz: trabajan ? 0.8 : 0,
      canto: 0.03,
      copias: { cuantas: [12, 1, 8], paso: [0.68, 1, 0.78] },
      aparte: [0, 7, 0],
      turno: 0.3,
    },
  );

const memoriaDeGpu = (copiado: boolean): readonly Solido[] =>
  [-1, 1].map((lado) =>
    caja(
      `memoria-de-gpu/${lado < 0 ? 'detras' : 'delante'}`,
      'memoria-de-gpu',
      [GPU.x - 2.7, 0.3, GPU.z + lado * 5.2],
      [3.4, 0.7, 2.4],
      'resina',
      {
        luz: copiado && lado > 0 ? 0.8 : 0,
        copias: { cuantas: [3, 1, 1], paso: [4.2, 1, 1] },
        aparte: [0, 3, 0],
        turno: 0.4,
      },
    ),
  );

/* ---- El otro zócalo ---- */

const OTRO = { x: -39, z: -3 } as const;

const OTRO_ZOCALO: readonly Solido[] = [
  caja('conexion-entre-zocalos/base', 'conexion-entre-zocalos', [-25.5, 0, -3], [13, 0.12, 6.4], 'laca', {
    tono: 0.45,
    canto: 0.02,
    aparte: [0, 1.6, 0],
    turno: 0.7,
  }),
  caja('conexion-entre-zocalos', 'conexion-entre-zocalos', [-25.5, 0.12, -5.5], [13, 0.14, 0.4], 'cobre', {
    canto: 0.02,
    copias: { cuantas: [1, 1, 7], paso: [1, 1, 0.83] },
    aparte: [0, 3.4, 0],
    turno: 0.6,
  }),
  caja('otro-procesador', 'otro-procesador', [OTRO.x, 0, OTRO.z], [14, CHIP, 16], 'laca', {
    tono: 0.25,
    ...letra('otro procesador', 6.9, 1.2),
  }),
  caja(
    'otro-procesador/silicio',
    'otro-procesador',
    [OTRO.x, CHIP, OTRO.z - 0.4],
    [11, DADO - CHIP, 11.6],
    'silicio',
    {
      tono: -0.45,
      aparte: [0, 2, 0],
      turno: 0.45,
    },
  ),
  caja(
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
  caja('otro-procesador/l3', 'otro-procesador', [OTRO.x, DADO, OTRO.z], [10, 0.8, 2.8], 'silicio', {
    tono: 0.45,
    aparte: [0, 5, 0],
    turno: 0.15,
  }),
  caja(
    'otro-procesador/controlador',
    'otro-procesador',
    [OTRO.x, DADO, OTRO.z + 3.2],
    [10, 0.7, 2.2],
    'silicio',
    {
      tono: 0.25,
      aparte: [0, 5, 0],
      turno: 0.15,
    },
  ),
  caja('memoria-lejana/hilos', 'memoria-lejana', [OTRO.x - 5.2, 0, 9], [0.3, 0.12, 7.6], 'cobre', {
    canto: 0.02,
    copias: { cuantas: [14, 1, 1], paso: [0.8, 1, 1] },
  }),
  ...modulo('memoria-lejana', 'memoria-lejana', [OTRO.x, MEMORIA_Z], 3),
];

/* ---- Lo que viaja ---- */

/** Encima de cada pieza, donde se deja la línea al pasar por ella. */
const SITIOS: Readonly<Record<Sitio, V3>> = {
  bufer: [BUFER.x + 2.6, TAPA + 1.4, BUFER.z],
  'controlador-de-memoria': [-8, DADO + 1.4, 3.6],
  'red-del-chip': [L3.x - 9.9, DADO + 1, -3],
  'cache-compartida': [L3.x + 2.25, DADO + 1.4, L3.z],
  'caches-propias': [NUCLEO.x, DADO + 1.8, NUCLEO.z + 1.7],
  nucleo: [NUCLEO.x, DADO + 1.6, NUCLEO.z - 0.4],
  'bufer-de-escritura': [NUCLEO.x, DADO + 1.7, NUCLEO.z - 2],
  iommu: [IOMMU.x, DADO + 0.7, IOMMU.z],
  'delante-de-la-iommu': [IOMMU.x + 1.9, DADO + 1.1, IOMMU.z],
  enlace: [15.4, 0.9, GPU.z],
  'dma-de-red': [RED.x - 5.6, 1.7, RED.z - 2.4],
  'memoria-de-gpu': [GPU.x - 2.7, 1.5, GPU.z + 5.2],
  'calculo-de-gpu': [GPU.x + 1.5, 1.7, GPU.z],
  'conexion-entre-zocalos': [-25.5, 0.9, -3],
  'otro-procesador': [OTRO.x, DADO + 1.3, OTRO.z],
  'memoria-lejana': [OTRO.x, TAPA + 0.6, MEMORIA_Z + 0.6],
  'pagina-ajena': [PAGINA_AJENA[0], TAPA + 0.6, PAGINA_AJENA[2]],
};

/** De qué pieza es la línea mientras está ahí. */
const DUENA: Partial<Readonly<Record<Sitio, string>>> = {
  'delante-de-la-iommu': 'iommu',
  'pagina-ajena': 'memoria',
};

const linea = (sitio: Sitio): Solido =>
  caja('linea', DUENA[sitio] ?? sitio, SITIOS[sitio], [2.2, 0.6, 1.2], 'dato', {
    luz: 1,
    ...letra('64 B', 0, 0.75, 'tinta'),
  });

const PLACA = caja('placa', null, [3, -0.7, 2.4], [106, 0.7, 41], 'laca', { tono: -0.35, canto: 0.15 });

export function montaje(estado: EstadoDeCaminos): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [3, 0, 2], distancia: 134, grados: -10, altura: 46 },
    solidos: [
      PLACA,
      ...OTRO_ZOCALO,
      ...PROCESADOR,
      ...MEMORIA,
      ...ENLACES,
      ...TARJETA_DE_RED,
      ...TARJETA_GRAFICA,
      bufer(estado.lleno),
      ...anillo(estado.ficha),
      registros(estado.timbre),
      aviso(estado.aviso),
      unidades(estado.linea === 'calculo-de-gpu'),
      ...memoriaDeGpu(estado.copiado),
      ...(estado.linea === null ? [] : [linea(estado.linea)]),
    ],
  };
}
