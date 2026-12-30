/**
 * El módulo de memoria de la lámina, de la placa a la celda, en sólidos.
 *
 * Es el DDR3 de 2 GiB de `lamina.ts`. La placa, los contactos, el encapsulado y sus bolas llevan las medidas de las
 * hojas de Micron. La forma del silicio, dónde cae cada banco en él, cómo se conecta y la forma del condensador no
 * las da ninguna fuente nuestra: son ilustración, y la lámina lo dice.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const LADO = 512;

export interface EstadoDeDram {
  /** Fila de la tesela que se mira, de 0 a 511. */
  readonly fila: number;
  /** 0, cerrada; 1, abierta: la tensión de su línea de palabra. */
  readonly abre: number;
  /** Lo lleno que está cada condensador, de 0 a 255, fila a fila. Se escribe siempre en la misma lista. */
  readonly carga: Uint8Array;
  /** Cambia cuando cambia `carga`. */
  readonly edicion: number;
  /** Cuánto se ha separado la línea de bit de la mitad de la tensión, de 0 a 1. */
  readonly bit: number;
  /** El dato que tiene cada chip en sus patas, de 0 a 1. */
  readonly chips?: readonly number[];
  /** La columna que se está leyendo, de 0 a 7: qué amplificador de cada ocho sale por su línea global. */
  readonly columna?: number | undefined;
}

/** Donde cae el primer bit de la letra que se sigue. */
export const LETRA = { fila: 255, columna: 256, byte: 0x48 } as const;
const LLENO = 236;

export function enReposo(): EstadoDeDram {
  const carga = cargaDePartida();
  escribirByte(carga, LETRA.fila, LETRA.columna, LETRA.byte);
  return { fila: LETRA.fila, abre: 0, carga, edicion: 1, bit: 0 };
}

/** Ocho celdas seguidas, con el bit de más peso a la izquierda. En un chip de verdad no caen juntas. */
export function escribirByte(carga: Uint8Array, fila: number, columna: number, byte: number): void {
  for (let i = 0; i < 8; i += 1) carga[fila * LADO + columna + i] = ((byte >> (7 - i)) & 1) * LLENO;
}

/** Unos y ceros sin ningún orden, los mismos en cada visita. */
export function cargaDePartida(): Uint8Array {
  let semilla = 20_120_101;
  // Son 262.144 celdas y esto se hace al abrir la página: con `Uint8Array.from` se nota.
  const carga = new Uint8Array(LADO * LADO);
  for (let i = 0; i < carga.length; i += 1) {
    semilla = (Math.imul(semilla, 1_664_525) + 1_013_904_223) >>> 0;
    if (semilla >>> 31 === 1) carga[i] = LLENO;
  }
  return carga;
}

/* ---- El módulo. Una unidad, un milímetro ---- */

const PLACA = { ancho: 133.35, fondo: 30, alto: 1.27 } as const;
const CARA = PLACA.alto;
const MUESCA = -PLACA.ancho / 2 + 54.68;
/** Centro de cada chip. Los números van de izquierda a derecha, y en el 4 está la primera letra de una palabra. */
const CHIPS_X = [-56.5, -43, -29.5, -16, 16, 29.5, 43, 56.5] as const;
const PASO_DE_CHIPS = 13.5;
const CHIP_Z = -5.2;
export const CHIP_ABIERTO = 4;
const FRENTE = PLACA.fondo / 2;

const arco = (
  x: number,
  z: number,
  radio: number,
  desde: number,
  hasta: number,
): readonly (readonly [number, number])[] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = ((desde + ((hasta - desde) * i) / 8) * Math.PI) / 180;
    return [x + Math.cos(a) * radio, z + Math.sin(a) * radio] as const;
  });

/** El perfil de la placa, con la muesca que impide pincharla del revés y las de los pestillos. */
const PERFIL = [
  [-PLACA.ancho / 2, -FRENTE],
  [PLACA.ancho / 2, -FRENTE],
  [PLACA.ancho / 2, -2.4],
  ...arco(PLACA.ancho / 2, -1, 1.4, 270, 90),
  [PLACA.ancho / 2, 8.2],
  [PLACA.ancho / 2 - 1.1, 9],
  [PLACA.ancho / 2 - 1.1, FRENTE - 0.6],
  [PLACA.ancho / 2 - 1.7, FRENTE],
  [MUESCA + 0.8, FRENTE],
  ...arco(MUESCA, FRENTE - 3.4, 0.8, 0, -180),
  [MUESCA - 0.8, FRENTE],
  [-PLACA.ancho / 2 + 1.7, FRENTE],
  [-PLACA.ancho / 2 + 1.1, FRENTE - 0.6],
  [-PLACA.ancho / 2 + 1.1, 9],
  [-PLACA.ancho / 2, 8.2],
  [-PLACA.ancho / 2, 0.4],
  ...arco(-PLACA.ancho / 2, -1, 1.4, 90, -90),
] as const;

const placa: readonly Solido[] = [
  {
    id: 'placa',
    pieza: 'modulo',
    forma: 'hoja',
    hoja: { contorno: PERFIL },
    grosor: PLACA.alto,
    en: [0, 0, 0],
    material: 'laca',
  },
  ...(
    [
      ['a', 48, MUESCA - 48.6],
      ['b', 72, MUESCA + 1.6],
    ] as const
  ).flatMap(([lado, cuantas, desde]): Solido[] => [
    {
      id: `contactos-${lado}`,
      pieza: 'contacto',
      forma: 'caja',
      en: [desde, CARA, FRENTE - 2.05],
      mide: [0.8, 0.03, 3.1],
      material: 'oro',
      copias: { cuantas: [cuantas, 1, 1], paso: [1, 1, 1] },
    },
    {
      id: `contactos-detras-${lado}`,
      pieza: 'contacto',
      forma: 'caja',
      en: [desde, -0.03, FRENTE - 2.05],
      mide: [0.8, 0.03, 3.1],
      material: 'oro',
      copias: { cuantas: [cuantas, 1, 1], paso: [1, 1, 1] },
    },
  ]),
];

/** Lo que va soldado con dos patas: cuerpo de cerámica y las puntas estañadas. */
function dePlaca(
  id: string,
  [x, z]: readonly [number, number],
  [ancho, fondo, alto]: V3,
  material: 'ceramica' | 'resina',
): Solido[] {
  const tumbado = ancho > fondo;
  const comun = { pieza: 'modulo', aparte: [0, 5, 0], turno: 1 } as const;
  return [
    {
      ...comun,
      id,
      forma: 'caja',
      en: [x, CARA, z],
      mide: tumbado ? [ancho * 0.62, alto * 0.94, fondo] : [ancho, alto * 0.94, fondo * 0.62],
      material,
    },
    ...[-1, 1].map((lado): Solido => ({
      ...comun,
      id: `${id}/${lado}`,
      forma: 'caja',
      en: tumbado ? [x + lado * ancho * 0.39, CARA, z] : [x, CARA, z + lado * fondo * 0.39],
      mide: tumbado ? [ancho * 0.22, alto, fondo * 1.04] : [ancho * 1.04, alto, fondo * 0.22],
      material: 'estaño',
    })),
  ];
}

const sueltos: readonly Solido[] = [
  ...CHIPS_X.flatMap((x, i) => [
    ...[-3.1, -1.05, 1.05, 3.1].flatMap((dx, k) =>
      dePlaca(`filtro-${i}-${k}`, [x + dx, -12.7], [1, 0.5, 0.5], 'ceramica'),
    ),
    ...[-2.6, 0, 2.6].flatMap((dx, k) =>
      dePlaca(`serie-${i}-${k}`, [x * 1.02 + dx, 5.4], [0.8, 1.6, 0.42], 'resina'),
    ),
  ]),
  ...[-49.75, -36.25, -22.75, 22.75, 36.25, 49.75].flatMap((x, i) =>
    [-9, -6.8, -4.6, -2.4].flatMap((z, k) => dePlaca(`reserva-${i}-${k}`, [x, z], [0.5, 1, 0.5], 'ceramica')),
  ),
];

/** Lo impreso en la placa: las cuatro esquinas de cada chip y el punto que dice por qué lado va. */
const serigrafia: readonly Solido[] = [CHIPS_X[0], CHIPS_X[4]].flatMap((x, mitad): Solido[] => {
  const comun = { pieza: 'modulo', material: 'papel', canto: 0.002 } as const;
  const [medioAncho, medioFondo] = [4.4, 5.65];
  return [
    ...[-1, 1].flatMap((lado): Solido[] => [
      {
        ...comun,
        id: `esquina-${mitad}-${lado}-x`,
        forma: 'caja',
        en: [x + lado * (medioAncho - 0.7), CARA, CHIP_Z - medioFondo],
        mide: [1.4, 0.012, 0.13],
        copias: { cuantas: [4, 1, 2], paso: [PASO_DE_CHIPS, 1, medioFondo * 2] },
      },
      {
        ...comun,
        id: `esquina-${mitad}-${lado}-z`,
        forma: 'caja',
        en: [x - medioAncho, CARA, CHIP_Z + lado * (medioFondo - 0.7)],
        mide: [0.13, 0.012, 1.4],
        copias: { cuantas: [4, 1, 1], paso: [PASO_DE_CHIPS, 1, 1] },
      },
      {
        ...comun,
        id: `esquina-${mitad}-${lado}-z2`,
        forma: 'caja',
        en: [x + medioAncho, CARA, CHIP_Z + lado * (medioFondo - 0.7)],
        mide: [0.13, 0.012, 1.4],
        copias: { cuantas: [4, 1, 1], paso: [PASO_DE_CHIPS, 1, 1] },
      },
    ]),
    {
      ...comun,
      id: `primera-pata-${mitad}`,
      forma: 'cilindro',
      en: [x - medioAncho - 0.55, CARA, CHIP_Z - medioFondo + 0.5],
      mide: [0.5, 0.012, 0.5],
      copias: { cuantas: [4, 1, 1], paso: [PASO_DE_CHIPS, 1, 1] },
    },
  ];
});

/** Los taladros con cobre por los que una pista pasa a otra cara. Dónde cae cada uno es ilustración. */
const vias: readonly Solido[] = [-9.4, 5.4].flatMap((x, i): Solido[] =>
  (
    [
      ['corona', 0.56, 0.014, 'oro'],
      ['hueco', 0.28, 0.016, 'resina'],
    ] as const
  ).map(([que, ancho, alto, material]) => ({
    id: `vias-${i}-${que}`,
    pieza: 'modulo',
    forma: 'cilindro',
    en: [x, CARA, -11.6],
    mide: [ancho, alto, ancho],
    material,
    canto: 0.002,
    copias: { cuantas: [5, 1, 9], paso: [1, 1, 1.3] },
  })),
);

/** La ficha del módulo: una memoria pequeña que dice qué es y a qué velocidad va. */
const spd: readonly Solido[] = [
  {
    id: 'spd',
    pieza: 'spd',
    forma: 'caja',
    en: [0, CARA + 0.1, 3.2],
    mide: [3, 0.75, 2],
    material: 'resina',
    aparte: [0, 9, 0],
    turno: 1,
    impresos: [{ texto: 'SPD', en: [0, 0], cuerpo: 0.8, tinta: 'claro' }],
  },
  ...[-1, 1].map((lado): Solido => ({
    id: `spd-patas-${lado}`,
    pieza: 'spd',
    forma: 'caja',
    en: [-0.98, CARA, 3.2 + lado * 1.25],
    mide: [0.3, 0.14, 0.7],
    material: 'estaño',
    copias: { cuantas: [4, 1, 1], paso: [0.65, 1, 1] },
    aparte: [0, 4.5, 0],
    turno: 1,
  })),
];

/** Las 64 líneas de datos: ocho por chip, de sus bolas a los contactos. */
function pistas(chips: readonly number[]): Solido[] {
  return CHIPS_X.flatMap((chip, c) =>
    Array.from({ length: 8 }, (_, i): Solido[] => {
      const arriba = chip + (i - 3.5) * 0.62;
      const abajo = chip * 1.02 + (i - 3.5) * 1;
      const luz = chips[c] ?? 0;
      const comun = {
        pieza: 'canal/datos',
        material: 'laca',
        tono: 0.22,
        luz,
        forma: 'caja',
        canto: 0.01,
      } as const;
      const quiebro: V3 = [(arriba + abajo) / 2, CARA, 7.7];
      return [
        { ...comun, id: `pista-${c}-${i}-a`, en: [arriba, CARA, 3.4], mide: [0.16, 0.022, 7] },
        {
          ...comun,
          id: `pista-${c}-${i}-b`,
          en: quiebro,
          mide: [0.16, 0.022, Math.hypot(abajo - arriba, 1.6)],
          giro: [0, (Math.atan2(abajo - arriba, 1.6) * 180) / Math.PI, 0],
        },
        { ...comun, id: `pista-${c}-${i}-c`, en: [abajo, CARA, 9.9], mide: [0.16, 0.022, 2.8] },
      ];
    }).flat(),
  );
}

/* Un chip por dentro. Las alturas son las del encapsulado de 1,2 mm; al despiezarlo se abre como un libro de pie. */

const SUSTRATO = CARA + 0.35;
const SILICIO = SUSTRATO + 0.26;
const DADO = { ancho: 4.6, fondo: 7.4, alto: 0.2 } as const;
const BANCOS_X = [-1.62, -0.54, 0.54, 1.62] as const;
const BANCO_Z = 1.86;
const TESELA = { ancho: 0.05376, fondo: 0.03584, pasoX: 0.05826, pasoZ: 0.0453 } as const;
export const TESELAS = 16;
export const SUBARRAYS = 64;
const BANCO_ABIERTO = { x: BANCOS_X[1], z: BANCO_Z } as const;

/** Cuánto sube cada capa y cuándo. Sale primero la de arriba, que es la que tapa. */
const CAPAS = {
  capsula: { aparte: [0, 25, 0], turno: 0.2 },
  hilos: { aparte: [0, 18.5, 0], turno: 0.4 },
  dado: { aparte: [0, 13.5, 0], turno: 0.6 },
  sustrato: { aparte: [0, 7.5, 0], turno: 0.8 },
  bolas: { aparte: [0, 3, 0], turno: 1 },
} as const satisfies Readonly<Record<string, { aparte: V3; turno: number }>>;

function chip(i: number, luz: number): Solido[] {
  const x = CHIPS_X[i] ?? 0;
  const z = CHIP_Z;
  const deBolas = [-1, 1].map((lado): readonly [string, number] => [
    lado < 0 ? 'izquierda' : 'derecha',
    x + (lado < 0 ? -3.2 : 1.6),
  ]);
  return [
    ...deBolas.flatMap(([lado, x0]): Solido[] => [
      {
        id: `pistillos-${i}-${lado}`,
        pieza: 'modulo',
        forma: 'cilindro',
        en: [x0, CARA, z - 4.8],
        mide: [0.42, 0.025, 0.42],
        material: 'oro',
        copias: { cuantas: [3, 1, 13], paso: [0.8, 1, 0.8] },
      },
      {
        id: `bolas-${i}-${lado}`,
        pieza: 'patas-de-datos',
        ejemplar: String(i),
        forma: 'esfera',
        en: [x0, CARA - 0.02, z - 4.8],
        mide: [0.46, 0.4, 0.46],
        material: 'estaño',
        copias: { cuantas: [3, 1, 13], paso: [0.8, 1, 0.8] },
        ...CAPAS.bolas,
      },
    ]),
    {
      id: `sustrato-${i}`,
      luz: luz * 0.35,
      pieza: 'chip',
      ejemplar: String(i),
      forma: 'caja',
      en: [x, SUSTRATO, z],
      mide: [8, 0.2, 10.5],
      material: 'laca',
      tono: 0.1,
      ...CAPAS.sustrato,
    },
    ...[-1, 1].map((lado): Solido => ({
      id: `dedos-${i}-${lado}`,
      pieza: 'chip',
      ejemplar: String(i),
      forma: 'caja',
      en: [x + lado * 3.4, SUSTRATO + 0.2, z - 3.23],
      mide: [0.42, 0.02, 0.1],
      material: 'oro',
      copias: { cuantas: [1, 1, 39], paso: [1, 1, 0.17] },
      ...CAPAS.sustrato,
    })),
    {
      id: `dado-${i}`,
      pieza: 'chip',
      ejemplar: String(i),
      forma: 'caja',
      en: [x, SILICIO, z],
      mide: [DADO.ancho, DADO.alto, DADO.fondo],
      material: 'silicio',
      tono: -0.2,
      canto: 0.02,
      ...CAPAS.dado,
    },
    ...BANCOS_X.flatMap((bx) =>
      [-1, 1].map((lado): Solido => ({
        id: `banco-${i}-${bx}-${lado}`,
        pieza: 'banco',
        ejemplar: String(i),
        forma: 'caja',
        en: [
          x + bx - (TESELA.pasoX * (TESELAS - 1)) / 2,
          SILICIO + DADO.alto,
          z + lado * BANCO_Z - (TESELA.pasoZ * (SUBARRAYS - 1)) / 2,
        ],
        mide: [TESELA.ancho, 0.012, TESELA.fondo],
        canto: 0.001,
        material: 'silicio',
        tono: 0.12,
        copias: { cuantas: [TESELAS, 1, SUBARRAYS], paso: [TESELA.pasoX, 1, TESELA.pasoZ] },
        ...CAPAS.dado,
      })),
    ),
    {
      id: `logica-${i}`,
      pieza: 'chip',
      ejemplar: String(i),
      forma: 'caja',
      en: [x, SILICIO + DADO.alto, z],
      mide: [4.2, 0.01, 0.42],
      material: 'silicio',
      tono: 0.4,
      canto: 0.001,
      ...CAPAS.dado,
    },
    ...[-1, 1].flatMap((lado): Solido[] => [
      {
        id: `almohadillas-${i}-${lado}`,
        pieza: 'chip',
        ejemplar: String(i),
        forma: 'caja',
        en: [x + lado * 2.2, SILICIO + DADO.alto, z - 3.23],
        mide: [0.1, 0.012, 0.1],
        material: 'oro',
        copias: { cuantas: [1, 1, 39], paso: [1, 1, 0.17] },
        ...CAPAS.dado,
      },
      {
        id: `hilos-${i}-${lado}`,
        pieza: 'patas-de-datos',
        ejemplar: String(i),
        forma: 'hilo',
        en: [x + lado * 2.2, SILICIO + DADO.alto, z - 3.23],
        hasta: [x + lado * 3.4, SUSTRATO + 0.21, z - 3.23],
        radio: 0.022,
        arco: 0.17,
        material: 'oro',
        luz,
        copias: { cuantas: [1, 1, 39], paso: [1, 1, 0.17] },
        ...CAPAS.hilos,
      },
    ]),
    {
      id: `capsula-${i}`,
      pieza: 'chip',
      ejemplar: String(i),
      forma: 'caja',
      en: [x, SUSTRATO + 0.2, z],
      mide: [8, 0.65, 10.5],
      material: 'resina',
      canto: 0.06,
      impresos: [
        { texto: 'DDR3-1600', en: [0, -2.2], cuerpo: 0.95, tinta: 'claro' },
        { texto: '256M × 8', en: [0, -0.4], cuerpo: 0.95, tinta: 'claro' },
      ],
      ...CAPAS.capsula,
    },
    {
      // El hoyo del molde: marca la esquina de la primera bola, y así no se suelda del revés.
      id: `orientacion-${i}`,
      pieza: 'chip',
      ejemplar: String(i),
      forma: 'cilindro',
      en: [x - 3.2, SUSTRATO + 0.85, z - 4.45],
      mide: [0.8, 0.008, 0.8],
      canto: 0.002,
      material: 'resina',
      tono: 0.7,
      ...CAPAS.capsula,
    },
  ];
}

/** La fila abierta vista desde el chip: un hilo de luz de lado a lado del banco. */
function filaEncendida({ abre, fila }: EstadoDeDram): Solido[] {
  if (abre === 0) return [];
  const z = enTeselaZ(ABIERTA.subarray) + (((fila + 0.5) * PASO.z) / 1000 - LARGO.z / 2) / 100;
  return [
    {
      id: 'fila-en-el-chip',
      pieza: 'fila',
      ejemplar: String(CHIP_ABIERTO),
      forma: 'caja',
      en: [
        CHIPS_X[CHIP_ABIERTO] + BANCO_ABIERTO.x,
        SILICIO + DADO.alto + 0.013,
        CHIP_Z + BANCO_ABIERTO.z + z / 10,
      ],
      mide: [ANCHO_BANCO / 10, ALTO_DE_FILA * 1e3, ANCHO_DE_FILA * 1e3],
      material: 'tungsteno',
      luz: abre,
      minimo: 2.5,
      senal: true,
      ...CAPAS.dado,
    },
  ];
}

/** El módulo entero, con lo que lleva dentro hasta la celda. */
export function dram(estado: EstadoDeDram): Montaje {
  const chips = estado.chips ?? [];
  return {
    metros: 0.001,
    pose: { mira: [0, 1, 1.2], distancia: 226, grados: -20, altura: 46 },
    solidos: [
      ...placa,
      ...pistas(chips),
      ...serigrafia,
      ...vias,
      ...sueltos,
      ...spd,
      ...CHIPS_X.flatMap((_, i) => chip(i, chips[i] ?? 0)),
      ...filaEncendida(estado),
    ],
    dentro: {
      pieza: 'banco',
      ejemplar: String(CHIP_ABIERTO),
      releva: `banco-${CHIP_ABIERTO}-${BANCO_ABIERTO.x}-1`,
      en: [CHIPS_X[CHIP_ABIERTO] + BANCO_ABIERTO.x, SILICIO + DADO.alto, CHIP_Z + BANCO_ABIERTO.z],
      montaje: banco(estado),
    },
  };
}

/* ---- El banco: 64 subarrays de 16 teselas. Una unidad, cien micras ---- */

const T = { ancho: 0.5376, fondo: 0.3584, pasoX: 0.5826, pasoZ: 0.453, alto: 0.12 } as const;
const ABIERTA = { columna: 9, subarray: 38 } as const;
const enTeselaX = (c: number): number => (c - (TESELAS - 1) / 2) * T.pasoX;
const enTeselaZ = (f: number): number => (f - (SUBARRAYS - 1) / 2) * T.pasoZ;
const ANCHO_BANCO = T.pasoX * TESELAS;

export function banco(estado: EstadoDeDram): Montaje {
  const x = enTeselaX(ABIERTA.columna);
  const z = enTeselaZ(ABIERTA.subarray);
  const buferZ = z + T.pasoZ / 2;
  const salida = 14.7;
  return {
    metros: 1e-4,
    niebla: [2.4, 5],
    pose: { mira: [0.1, 0, 2.6], distancia: 21, grados: -28, altura: 38 },
    solidos: [
      {
        id: 'suelo',
        pieza: 'banco',
        forma: 'caja',
        en: [0, -0.02, 0],
        mide: [10.4, 0.03, 30.4],
        material: 'silicio',
        tono: -0.5,
        canto: 0.01,
      },
      {
        id: 'teselas',
        pieza: 'tesela',
        forma: 'caja',
        en: [enTeselaX(0), 0.01, enTeselaZ(0)],
        mide: [T.ancho, T.alto, T.fondo],
        canto: 0.008,
        material: 'silicio',
        copias: {
          cuantas: [TESELAS, 1, SUBARRAYS],
          paso: [T.pasoX, 1, T.pasoZ],
          menos: [ABIERTA.columna, 0, ABIERTA.subarray],
        },
      },
      {
        id: 'descodificador',
        pieza: 'descodificador-de-filas',
        forma: 'caja',
        en: [-ANCHO_BANCO / 2 - 0.2, 0.01, enTeselaZ(0)],
        mide: [0.24, 0.16, 0.4],
        material: 'silicio',
        tono: 0.35,
        copias: { cuantas: [1, 1, SUBARRAYS], paso: [1, 1, T.pasoZ] },
      },
      ...(estado.abre > 0
        ? [
            {
              id: 'fila-abierta',
              pieza: 'fila',
              forma: 'caja',
              en: [
                0,
                T.alto + 0.01 - 0.0007,
                z + (((estado.fila + 0.5) * PASO.z) / 1000 - LARGO.z / 2) / 100,
              ],
              mide: [ANCHO_BANCO, ALTO_DE_FILA * 1e4, ANCHO_DE_FILA * 1e4],
              minimo: 2.5,
              senal: true,
              material: 'tungsteno',
              luz: estado.abre,
            } as const,
          ]
        : []),
      {
        id: 'bufer',
        pieza: 'bufer-de-fila',
        forma: 'caja',
        en: [(0.5 / LADO - 0.5) * ANCHO_BANCO, 0.01, buferZ],
        mide: [(ANCHO_BANCO / LADO) * 0.7, 0.15, 0.07],
        canto: 0.0008,
        material: 'cobre',
        copias: { cuantas: [LADO, 1, 1], paso: [ANCHO_BANCO / LADO, 1, 1], ...lineasDeBit(estado) },
      },
      {
        id: 'bufer-global',
        pieza: 'bufer-global',
        forma: 'caja',
        en: [(0.5 / 64 - 0.5) * ANCHO_BANCO, 0.01, salida + 0.15],
        mide: [0.11, 0.18, 0.3],
        material: 'silicio',
        tono: 0.35,
        copias: { cuantas: [64, 1, 1], paso: [ANCHO_BANCO / 64, 1, 1] },
      },
      {
        id: 'lineas-globales',
        pieza: 'descodificador-de-columnas',
        forma: 'caja',
        en: [(0.5 / 64 - 0.5) * ANCHO_BANCO, 0.17, (buferZ + salida) / 2],
        mide: [0.018, 0.008, salida - buferZ],
        canto: 0.001,
        material: 'cobre',
        copias: { cuantas: [64, 1, 1], paso: [ANCHO_BANCO / 64, 1, 1], ...lineasGlobales(estado) },
      },
    ],
    dentro: { pieza: 'tesela', en: [x, 0.01 + T.alto, z], montaje: tesela(estado) },
  };
}

/** Lo que marcan las 512 líneas de bit: cada una, el dato de su celda en la fila abierta. */
function lineasDeBit({ carga, fila, bit, edicion }: EstadoDeDram): { luces: Uint8Array; edicion: number } {
  const luces = carga
    .slice(fila * LADO, (fila + 1) * LADO)
    .map((lleno) => (lleno > 127 ? Math.round(bit * 255) : 0));
  return { luces, edicion: (edicion * 512 + fila) * 1024 + Math.round(bit * 1000) };
}

/** Lo que llevan las 64 líneas globales: cada una, el dato del amplificador que le toca. Si no se lee nada, ninguno. */
function lineasGlobales({ columna, ...estado }: EstadoDeDram): { luces: Uint8Array; edicion: number } {
  const { luces, edicion } = lineasDeBit(estado);
  return {
    luces: Uint8Array.from({ length: 64 }, (_, linea) =>
      columna === undefined ? 0 : (luces[linea * 8 + columna] ?? 0),
    ),
    edicion: edicion * 9 + (columna ?? 8),
  };
}

/* ---- La tesela: 512 filas por 512 columnas. Una unidad, una micra ---- */

const PASO = { x: 105, z: 70 } as const;
/** Lo que mide una línea de palabra, en metros. */
const ANCHO_DE_FILA = 19e-9;
const ALTO_DE_FILA = 50e-9;
const LARGO = { x: (LADO * PASO.x) / 1000, z: (LADO * PASO.z) / 1000 } as const;

export function tesela(estado: EstadoDeDram): Montaje {
  const bits = lineasDeBit(estado);
  const de = (resto: 0 | 1): Uint8Array => bits.luces.filter((_, i) => i % 2 === resto);
  return {
    metros: 1e-6,
    niebla: [3, 7],
    pose: { mira: [0, 0, 1], distancia: 104, grados: -28, altura: 52 },
    solidos: [
      // La oblea sobre la que está todo, rebajada donde van las celdas, que traen la suya.
      ...(
        [
          ['suelo', [0, -T.alto * 100, 0], [T.ancho * 100, T.alto * 100 - 0.46, T.fondo * 100]],
          ['delante', [0, -0.46, LARGO.z / 2 + 2.3], [LARGO.x + 4.2, 0.46, 4.6]],
          ['detras', [0, -0.46, -LARGO.z / 2 - 2.3], [LARGO.x + 4.2, 0.46, 4.6]],
          ['derecha', [LARGO.x / 2 + 1.05, -0.46, 0], [2.1, 0.46, LARGO.z]],
          ['izquierda', [-LARGO.x / 2 - 1.05, -0.46, 0], [2.1, 0.46, LARGO.z]],
        ] as const
      ).map(([lado, en, mide]): Solido => ({
        id: `oblea-${lado}`,
        pieza: 'tesela',
        forma: 'caja',
        en,
        mide,
        material: 'silicio',
        tono: -0.35,
        canto: 0.004,
      })),
      ...([0, 1] as const).map((resto): Solido => ({
        id: `amplificadores-${resto}`,
        pieza: 'amplificador',
        forma: 'caja',
        en: [((resto + 0.5) * PASO.x) / 1000 - LARGO.x / 2, 0, (resto === 0 ? 1 : -1) * (LARGO.z / 2 + 2.3)],
        mide: [0.16, 0.42, 3.6],
        canto: 0.02,
        material: 'silicio',
        tono: 0.35,
        copias: {
          cuantas: [LADO / 2, 1, 1],
          paso: [(PASO.x * 2) / 1000, 1, 1],
          luces: de(resto),
          edicion: bits.edicion,
        },
      })),
      ...([0, 1] as const).map((resto): Solido => ({
        id: `excitadores-${resto}`,
        pieza: 'linea-de-palabra',
        forma: 'caja',
        en: [(resto === 0 ? 1 : -1) * (LARGO.x / 2 + 1.05), 0, ((resto + 0.5) * PASO.z) / 1000 - LARGO.z / 2],
        mide: [1.6, 0.42, 0.105],
        canto: 0.012,
        material: 'silicio',
        tono: 0.2,
        copias: { cuantas: [1, 1, LADO / 2], paso: [1, 1, (PASO.z * 2) / 1000] },
      })),
      // La fila pasa por debajo de los condensadores: la señal va por encima, para no perderla de vista al bajar.
      ...(estado.abre > 0
        ? [
            {
              id: 'fila-en-la-tesela',
              pieza: 'fila',
              forma: 'caja',
              en: [
                0,
                (VASO.base + VASO.alto) / 100 + 0.02,
                ((estado.fila + 0.5) * PASO.z) / 1000 - LARGO.z / 2,
              ],
              mide: [LARGO.x, ALTO_DE_FILA * 1e6, ANCHO_DE_FILA * 1e6],
              material: 'tungsteno',
              luz: estado.abre,
              minimo: 2.5,
              senal: true,
            } as const,
          ]
        : []),
    ],
    dentro: {
      pieza: 'tesela',
      en: [-LARGO.x / 2 + PASO.x / 2000, 0, -LARGO.z / 2 + PASO.z / 2000],
      montaje: celdas(estado),
    },
  };
}

/* ---- Las celdas: un transistor y un condensador cada una. Una unidad, diez nanómetros ---- */

const CX = PASO.x / 10;
const CZ = PASO.z / 10;
const COLUMNA = 260;
const VASO = { base: 9, alto: 34, ancho: 6.3, pared: 0.55 } as const;

export function celdas(estado: EstadoDeDram): Montaje {
  const { fila, abre, carga, edicion } = estado;
  const centro: V3 = [((LADO - 1) * CX) / 2, 0, ((LADO - 1) * CZ) / 2];
  const mira: V3 = [COLUMNA * CX, 0, fila * CZ];
  const comun = { corta: 'siempre' } as const;
  return {
    metros: 1e-8,
    niebla: [1.9, 4.6],
    pose: { mira: [mira[0] - CX / 2, 17, mira[2]], distancia: 172, grados: -23, altura: 24 },
    corte: {
      grados: 90,
      pasaPor: mira,
      recorrido: 90,
      borde: (Math.max(fila, LADO - 1 - fila) + 1) * CZ,
      parte: 0.5,
    },
    solidos: [
      {
        ...comun,
        id: 'oblea',
        pieza: 'transistor',
        forma: 'caja',
        en: [centro[0], -46, centro[2]],
        mide: [LADO * CX, 36, LADO * CZ],
        canto: 0.01,
        material: 'silicio',
      },
      {
        ...comun,
        id: 'aislante',
        pieza: 'transistor',
        forma: 'caja',
        en: [centro[0], -10, centro[2]],
        mide: [LADO * CX, 10, LADO * CZ],
        canto: 0.01,
        material: 'oxido',
      },
      {
        ...comun,
        id: 'canales',
        pieza: 'transistor',
        forma: 'caja',
        en: [0, -10, CZ / 2],
        mide: [4.4, 10.05, 11.6],
        canto: 0.2,
        material: 'silicio',
        tono: 0.25,
        copias: { cuantas: [LADO, 1, LADO / 2], paso: [CX, 1, CZ * 2] },
      },
      {
        ...comun,
        id: 'palabras',
        pieza: 'linea-de-palabra',
        forma: 'caja',
        en: [centro[0], -6.4, 0],
        mide: [LADO * CX, 5, 1.9],
        canto: 0.25,
        material: 'tungsteno',
        copias: { cuantas: [1, 1, LADO], paso: [1, 1, CZ], menos: [0, 0, fila] },
      },
      {
        ...comun,
        id: `palabra-${fila}`,
        pieza: 'linea-de-palabra',
        forma: 'caja',
        en: [centro[0], -6.4, fila * CZ],
        mide: [LADO * CX, 5, 1.9],
        canto: 0.25,
        material: 'tungsteno',
        luz: abre,
      },
      {
        ...comun,
        id: 'bits',
        pieza: 'linea-de-bit',
        forma: 'caja',
        en: [CX / 2, 2.6, centro[2]],
        mide: [1.9, 3.2, LADO * CZ],
        canto: 0.3,
        material: 'cobre',
        copias: { cuantas: [LADO, 1, 1], paso: [CX, 1, 1], ...lineasDeBit(estado) },
      },
      {
        ...comun,
        id: 'pies',
        pieza: 'condensador',
        forma: 'cilindro',
        en: [0, 0, 0],
        mide: [3, VASO.base, 3],
        canto: 0.2,
        material: 'tungsteno',
        copias: { cuantas: [LADO, 1, LADO], paso: [CX, 1, CZ] },
      },
      {
        ...comun,
        id: 'condensadores',
        pieza: 'condensador',
        forma: 'vaso',
        en: [0, VASO.base, 0],
        mide: [VASO.ancho, VASO.alto, VASO.ancho],
        pared: VASO.pared,
        material: 'electrodo',
        copias: { cuantas: [LADO, 1, LADO], paso: [CX, 1, CZ], luces: carga, edicion },
      },
    ],
  };
}
