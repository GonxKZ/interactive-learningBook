/**
 * PROVISIONAL. Del módulo a la celda, mientras llega `dram(estado)` del equipo Motor.
 *
 * Las medidas del módulo y del encapsulado son las de `dram.md`; las de dentro, las del primer prototipo de Motor.
 * Todo está tumbado, con la cara de los chips hacia arriba. Sirve para ensayar el ritmo de la caída.
 */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { azar, caja, cilindro, enFila, esfera, tramo } from './utiles.ts';

export interface EstadoDeLaMemoria {
  /** Luz de cada chip. */
  readonly chips: readonly number[];
  /** De 0, cerrada, a 1, apartada: la tapa del chip en el que se entra. */
  readonly tapa: number;
  /** Luz de la fila abierta. */
  readonly fila: number;
  /** Ancho con el que se dibuja la fila, en metros. */
  readonly grosor: number;
  /** De 0 a 1: lo que tapa por delante la fila que se mira, entero o apartado. */
  readonly corte: number;
  /** Lo llenos que están los condensadores que guardan un 1. */
  readonly carga: number;
  /** Lo que se aparta la línea de bit de la mitad, de 0 a 1. */
  readonly bit: number;
  /** De 0 a 1: cuánto se ha abierto paso la cámara para ponerse de lado. */
  readonly rodeo: number;
}

export interface Nivel {
  readonly metros: number;
  readonly solidos: readonly Solido[];
}

/** La H: 0x48, del bit que más vale al que menos. */
export const BITS = [0, 1, 0, 0, 1, 0, 0, 0] as const;
export const CHIP_DE_LA_H = 4;
const CHIPS_X = [-54.5, -39.5, -24.5, -9.5, 9.5, 24.5, 39.5, 54.5] as const;
const GRUESO = 1.27;
export const CHIP_EN: V3 = [CHIPS_X[CHIP_DE_LA_H], GRUESO, -2];

export function modulo({ chips }: EstadoDeLaMemoria): Nivel {
  const fijos: readonly Solido[] = [
    caja('pcb', [0, 0, 0], [133.35, GRUESO, 30], 'laca', { pieza: 'modulo' }),
    caja('contactos-a', [-65.5, GRUESO, 13.4], [0.8, 0.05, 2.6], 'oro', {
      pieza: 'contactos',
      copias: enFila([53, 1, 1], [1, 0, 0]),
    }),
    caja('contactos-b', [-9.5, GRUESO, 13.4], [0.8, 0.05, 2.6], 'oro', {
      pieza: 'contactos',
      copias: enFila([76, 1, 1], [1, 0, 0]),
    }),
    caja('muesca', [-11.4, -0.01, 13.5], [1.5, GRUESO + 0.04, 3.2], 'plastico', { tono: -1 }),
    caja('ficha', [0, GRUESO, 4], [3, 0.7, 2], 'resina'),
    caja('etiqueta', [47, GRUESO, -12.4], [30, 0.03, 4], 'papel', {
      impresos: [{ texto: '2 GiB  DDR3-1600', en: [0, 0], cuerpo: 2.2 }],
    }),
  ];
  const deCadaChip = CHIPS_X.flatMap((x, i): readonly Solido[] => {
    const luz = chips[i] ?? 0;
    return [
      ...(i === CHIP_DE_LA_H
        ? []
        : [
            caja(`chip-${i}-base`, [x, GRUESO, -2], [8.5, 0.36, 11], 'laca', {
              pieza: 'chip',
              tono: -0.3,
              luz,
            }),
            caja(`chip-${i}`, [x, GRUESO + 0.36, -2], [8, 0.8, 10.5], 'resina', {
              pieza: 'chip',
            }),
          ]),
      caja(`redes-${i}`, [x - 3, GRUESO, 5.4], [1.2, 0.5, 2.2], 'ceramica', {
        tono: -0.2,
        copias: enFila([4, 1, 1], [2, 0, 0]),
      }),
      caja(`desacoplo-${i}`, [x - 3, GRUESO, -9.6], [1.4, 0.7, 0.8], 'ceramica', {
        copias: enFila([4, 1, 1], [2, 0, 0]),
      }),
      caja(`salidas-${i}`, [x - 3.15, GRUESO, 9.4], [0.2, 0.05, 5.4], 'cobre', {
        pieza: 'datos',
        luz: luz * 0.8,
        copias: enFila([8, 1, 1], [0.9, 0, 0]),
      }),
    ];
  });
  return { metros: 1e-3, solidos: [...fijos, ...deCadaChip] };
}

// --- El chip, en milímetros ---------------------------------------------------------------------------------

/** Ancho de la fila dibujada, en metros, por debajo del cual se distinguen las celdas. */
const LEJOS = 6e-8;
/** Lo que mide de ancho la línea de palabra en nuestro dibujo, en metros. */
export const ANCHO_REAL = 17e-9;
const CARA = 0.76;
/** Con la fila más estrecha que esto, en metros, ya se está dentro del banco y la dibuja él. */
const DE_CERCA = 1.6e-6;
const BANCOS_X = [-1.62, -0.54, 0.54, 1.62] as const;
const BANCO_Z = 1.86;
export const BANCO_EN: V3 = [BANCOS_X[2], CARA, BANCO_Z];
const T = { ancho: 0.5376, fondo: 0.3584, pasoX: 0.5826, pasoZ: 0.453, alto: 0.02 } as const;
const TESELA = { columna: 9, subarray: 30 } as const;
const teselaX = (c: number): number => (c - 7.5) * T.pasoX;
const teselaZ = (f: number): number => (f - 31.5) * T.pasoZ;
const ANCHO_DEL_BANCO = 16 * T.pasoX;
/** La fila que se abre está en medio de su tesela. */
const FILA = 255;

export function chip({ tapa, fila, grosor, chips }: EstadoDeLaMemoria): Nivel {
  const luz = chips[CHIP_DE_LA_H] ?? 0;
  // La tapa se despega y se va hacia arriba del módulo, para no pasar por delante de la cámara.
  const tapaZ = -13 * tapa * tapa,
    tapaY = 0.4 + Math.sin(Math.PI * Math.min(1, tapa * 1.2)) * 1.1 + tapa * 0.6;
  const lado = CARA + 0.002;
  return {
    metros: 1e-3,
    solidos: [
      esfera('bolas-a', [-3.2, 0, -4.8], [0.42, 0.4, 0.42], 'estaño', {
        copias: enFila([3, 1, 13], [0.8, 0, 0.8]),
      }),
      esfera('bolas-b', [1.6, 0, -4.8], [0.42, 0.4, 0.42], 'estaño', {
        copias: enFila([3, 1, 13], [0.8, 0, 0.8]),
      }),
      caja('sustrato', [0, 0, 0], [8.5, 0.36, 11], 'laca', {
        pieza: 'chip',
        tono: -0.3,
        luz: luz * (1 - tapa),
      }),
      caja('sustrato-de-arriba', [0, 0.36, 0], [8, 0.14, 10.5], 'laca', { pieza: 'chip', tono: -0.3 }),
      caja('dedos', [-3.5, 0.5, -3.23], [0.34, 0.012, 0.09], 'oro', {
        copias: enFila([2, 1, 39], [7, 0, 0.17]),
      }),
      caja('dado', [0, 0.5, 0], [4.6, CARA - 0.5, 7.4], 'silicio', { pieza: 'dado', tono: -0.4 }),
      ...Array.from({ length: 78 }, (_, i): Solido => {
        const s = i % 2 === 0 ? 1 : -1,
          z = -3.23 + Math.floor(i / 2) * 0.17;
        return {
          id: `hilo-${i}`,
          forma: 'hilo',
          en: [s * 2.18, CARA, z],
          hasta: [s * 3.5, 0.51, z],
          radio: 0.014,
          arco: 0.16,
          material: 'oro',
        };
      }),
      ...BANCOS_X.flatMap((x, i) =>
        [-1, 1].flatMap((s): readonly Solido[] => {
          const abierto = i === 2 && s === 1;
          return abierto
            ? []
            : [
                caja(
                  `banco-${i}-${s}`,
                  [x, CARA, s * BANCO_Z],
                  [ANCHO_DEL_BANCO / 10, 0.003, 2.9],
                  'silicio',
                  { pieza: 'banco', tono: 0.1 },
                ),
                caja(
                  `banco-${i}-${s}-filas`,
                  [x, CARA + 0.003, s * BANCO_Z - 1.427],
                  [0.93, 0.0015, 0.036],
                  'silicio',
                  { pieza: 'banco', tono: 0.5, copias: enFila([1, 1, 64], [0, 0, 0.0453]) },
                ),
              ];
        }),
      ),
      caja('centro', [-2.06, CARA, 0], [0.12, 0.008, 0.3], 'silicio', {
        tono: 0.6,
        copias: enFila([26, 1, 1], [0.165, 0, 0]),
      }),
      // La fila encendida, vista desde el chip.
      ...(grosor < DE_CERCA
        ? []
        : [
            caja(
              'fila-del-chip',
              [BANCO_EN[0], lado, BANCO_Z + teselaZ(TESELA.subarray) / 10],
              [ANCHO_DEL_BANCO / 10, 0.0006, grosor * 1e3],
              'dato',
              { luz: fila },
            ),
          ]),
      ...(tapa < 1
        ? [
            caja('tapa', [0, tapaY + 0.1, tapaZ], [8, 0.76, 10.5], 'resina', {
              pieza: 'chip',
              giro: [-24 * tapa, 0, 0],
            }),
          ]
        : []),
    ],
  };
}

// --- El banco, en décimas de milímetro ------------------------------------------------------------------------

export const TESELA_EN: V3 = [teselaX(TESELA.columna), 0, teselaZ(TESELA.subarray)];

export function banco({ fila, grosor }: EstadoDeLaMemoria): Nivel {
  const [x0, , z0] = TESELA_EN;
  const izquierda = -ANCHO_DEL_BANCO / 2,
    derecha = ANCHO_DEL_BANCO / 2;
  const a = x0 - 0.27,
    b = x0 + 0.27;
  const deLejos = grosor >= DE_CERCA;
  const parteDeFila = (id: string, de: number, hasta: number): Solido =>
    caja(id, [(de + hasta) / 2, T.alto + 0.0002, z0], [hasta - de, 0.004, grosor * 1e4], 'dato', {
      luz: deLejos ? 0 : fila,
    });
  return {
    metros: 1e-4,
    solidos: [
      caja('suelo-a', [0, -0.05, (z0 - 0.2 - 15) / 2], [10.4, 0.04, z0 - 0.2 + 15], 'silicio', {
        tono: -0.6,
      }),
      caja('suelo-b', [0, -0.05, (z0 + 0.2 + 15) / 2], [10.4, 0.04, 15 - z0 - 0.2], 'silicio', {
        tono: -0.6,
      }),
      ...Array.from({ length: 64 }, (_, f) => f).flatMap((f): readonly Solido[] => {
        const z = teselaZ(f);
        const base = { pieza: 'tesela', tono: 0.15 } as const;
        return [
          ...(f === TESELA.subarray
            ? [
                caja(`teselas-${f}-a`, [teselaX(0), 0, z], [T.ancho, T.alto, T.fondo], 'silicio', {
                  ...base,
                  copias: enFila([TESELA.columna, 1, 1], [T.pasoX, 0, 0]),
                }),
                caja(
                  `teselas-${f}-b`,
                  [teselaX(TESELA.columna + 1), 0, z],
                  [T.ancho, T.alto, T.fondo],
                  'silicio',
                  { ...base, copias: enFila([15 - TESELA.columna, 1, 1], [T.pasoX, 0, 0]) },
                ),
              ]
            : [
                caja(`teselas-${f}`, [teselaX(0), 0, z], [T.ancho, T.alto, T.fondo], 'silicio', {
                  ...base,
                  copias: enFila([16, 1, 1], [T.pasoX, 0, 0]),
                }),
              ]),
          caja(
            `amplificadores-${f}`,
            [izquierda + 0.0455, 0, z + T.pasoZ / 2],
            [0.03, 0.034, 0.06],
            'silicio',
            { pieza: 'amplificadores', tono: 0.7, copias: enFila([103, 1, 1], [0.0905, 0, 0]) },
          ),
        ];
      }),
      caja('descodificador', [izquierda - 0.2, 0, teselaZ(0)], [0.24, 0.05, 0.4], 'silicio', {
        tono: 0.8,
        copias: enFila([1, 1, 64], [0, 0, T.pasoZ]),
      }),
      ...(deLejos
        ? []
        : [parteDeFila('fila-izquierda', izquierda - 0.1, a), parteDeFila('fila-derecha', b, derecha)]),
    ],
  };
}

// --- La tesela, en micras ---------------------------------------------------------------------------------------

const N = 512;
const PASO = { x: 0.105, z: 0.07 } as const;
const LARGO = { x: N * PASO.x, z: N * PASO.z } as const;

export function tesela({ fila, grosor }: EstadoDeLaMemoria): Nivel {
  const z = (FILA + 0.5) * PASO.z - LARGO.z / 2;
  // De lejos es una losa lisa, como sus vecinas. Al llegar se hunde y quedan a la vista las filas.
  const losa = 2 * tramo(LEJOS * 1.5, LEJOS * 5, grosor);
  return {
    metros: 1e-6,
    solidos: [
      ...(losa > 0.002
        ? [
            caja('losa', [0, -0.5, 0], [LARGO.x, 0.5 + losa, LARGO.z - 1], 'silicio', {
              pieza: 'tesela',
              tono: 0.15,
            }),
          ]
        : []),
      caja('base', [0, -4.5, 0], [LARGO.x + 4, 4, LARGO.z + 9], 'silicio', { tono: -0.6 }),
      caja(
        'amplificadores-de-la-tesela',
        [-LARGO.x / 2 + PASO.x, -0.5, LARGO.z / 2 + 2.3],
        [0.16, 0.92, 3.6],
        'silicio',
        { tono: 0.6, copias: enFila([N / 2, 1, 2], [PASO.x * 2, 0, -LARGO.z - 4.6]) },
      ),
      caja('excitadores', [-LARGO.x / 2 - 1.05, -0.5, -LARGO.z / 2 + PASO.z], [1.6, 0.92, 0.1], 'silicio', {
        tono: 0.6,
        copias: enFila([2, 1, N / 2], [LARGO.x + 2.1, 0, PASO.z * 2]),
      }),
      // En cuanto se ve la línea de palabra de verdad, la releva en el mismo sitio.
      ...(grosor > ANCHO_REAL * 1.2
        ? [
            caja(
              'fila-de-la-tesela',
              [0, losa + 0.02, z - 0.035],
              [LARGO.x + 3, 0.02, grosor * 1e6],
              'dato',
              { luz: fila },
            ),
          ]
        : []),
    ],
  };
}
export const CELDA_EN: V3 = [-LARGO.x / 2 + PASO.x / 2, 0, -LARGO.z / 2 + PASO.z / 2];

// --- La celda, en decenas de nanómetros ----------------------------------------------------------------------------

const C = { x: 10.5, z: 7 } as const;
/** Donde la pone Motor: fila 255, columnas 256 a 263. Que los ocho bits estén juntos es una licencia del dibujo. */
export const PRIMERA_COLUMNA = 256;
const VASO = { base: 9, alto: 34, ancho: 6.4 } as const;
/** El vaso del segundo 1 de la H, que es por el que se baja. */
const COLUMNA_DEL_VASO = PRIMERA_COLUMNA + 4;
export const LETRA_EN: V3 = [(PRIMERA_COLUMNA + 3.5) * C.x, 26, FILA * C.z];
export const VASO_EN: V3 = [COLUMNA_DEL_VASO * C.x, VASO.base, FILA * C.z];
/** Debajo del vaso, un poco hacia dentro: la puerta que lo conecta con su línea de bit. */
export const CANAL_EN: V3 = [COLUMNA_DEL_VASO * C.x, 0, FILA * C.z - 3.5];

export function celda({ fila, grosor, corte, carga, bit, rodeo }: EstadoDeLaMemoria): Nivel {
  const cx = ((N - 1) * C.x) / 2,
    ancho = N * C.x;
  const zFila = FILA * C.z,
    frente = zFila + 2.6;
  const fondoDetras = frente + C.z,
    fondoDelante = N * C.z - frente;
  // Lo que hay delante de la fila se hunde, y la fila queda en el borde de un corte.
  const queda = 1 - corte;
  // La luz de la letra sube en su vaso según se llega, y no aparece de golpe.
  const asoma = 1 - tramo(LEJOS * 0.3, LEJOS, grosor);
  const hueco0 = (COLUMNA_DEL_VASO - 0.5) * C.x,
    hueco1 = hueco0 + C.x;
  const bloque = (
    id: string,
    y: number,
    alto: number,
    material: Solido['material'],
    tono: number,
  ): readonly Solido[] => [
    caja(`${id}-detras`, [cx, y, frente - fondoDetras / 2], [ancho, alto, fondoDetras], material, { tono }),
    ...(queda > 0.01
      ? [
          caja(
            `${id}-delante`,
            [cx, y - corte * 52, frente + fondoDelante / 2],
            [ancho, alto, fondoDelante],
            material,
            { tono },
          ),
        ]
      : []),
  ];
  const detras = enFila([N, 1, FILA], [C.x, 0, C.z]);
  const vasos: Solido[] = [
    {
      id: 'vasos-detras',
      forma: 'vaso',
      en: [0, VASO.base, 0],
      mide: [VASO.ancho, VASO.alto, VASO.ancho],
      pared: 0.55,
      material: 'electrodo',
      copias: detras,
      tono: 0.1,
    },
    {
      id: 'vasos-izquierda',
      forma: 'vaso',
      en: [0, VASO.base, zFila],
      mide: [VASO.ancho, VASO.alto, VASO.ancho],
      pared: 0.55,
      material: 'electrodo',
      copias: enFila([PRIMERA_COLUMNA, 1, 1], [C.x, 0, 0]),
    },
    {
      id: 'vasos-derecha',
      forma: 'vaso',
      en: [(PRIMERA_COLUMNA + 8) * C.x, VASO.base, zFila],
      mide: [VASO.ancho, VASO.alto, VASO.ancho],
      pared: 0.55,
      material: 'electrodo',
      copias: enFila([N - PRIMERA_COLUMNA - 8, 1, 1], [C.x, 0, 0]),
    },
  ];
  if (queda > 0.02) {
    vasos.push({
      id: 'vasos-delante',
      forma: 'vaso',
      en: [0, VASO.base - corte * 52, zFila + C.z],
      mide: [VASO.ancho, VASO.alto, VASO.ancho],
      pared: 0.55,
      material: 'electrodo',
      copias: enFila([N, 1, N - FILA - 1], [C.x, 0, C.z]),
      tono: 0.1,
    });
  }
  // El resto de la fila guarda otras letras: se intuyen.
  const vecinas = Array.from({ length: 36 }, (_, i) => PRIMERA_COLUMNA - 14 + i).filter(
    (c) => (c < PRIMERA_COLUMNA || c >= PRIMERA_COLUMNA + 8) && azar(c) > 0.5,
  );
  return {
    metros: 1e-8,
    solidos: [
      ...bloque('oblea', -50, 40, 'silicio', -0.35),
      // Alrededor de la celda en la que se entra no hay aislante, para poder verle el costado.
      // La piel de encima es del mismo silicio que la losa que la tapaba: al retirarse no se nota.
      caja(
        'piel-izquierda',
        [hueco0 / 2 - C.x, 0, frente - fondoDetras / 2],
        [hueco0 + 2 * C.x, 0.12, fondoDetras],
        'silicio',
        { tono: 0.15 },
      ),
      caja(
        'piel-derecha',
        [(hueco1 + ancho) / 2, 0, frente - fondoDetras / 2],
        [ancho - hueco1, 0.12, fondoDetras],
        'silicio',
        { tono: 0.15 },
      ),
      caja(
        'piel-fondo',
        [(hueco0 + hueco1) / 2, 0, (frente - 14) / 2],
        [hueco1 - hueco0, 0.12, frente - 14],
        'silicio',
        { tono: 0.15 },
      ),
      ...(queda > 0.01
        ? [
            caja(
              'piel-delante',
              [cx, -corte * 52, frente + fondoDelante / 2],
              [ancho, 0.12, fondoDelante],
              'silicio',
              { tono: 0.15 },
            ),
          ]
        : []),
      caja(
        'aislante-izquierda',
        [hueco0 / 2 - C.x, -10, frente - fondoDetras / 2],
        [hueco0 + 2 * C.x, 10, fondoDetras],
        'oxido',
      ),
      caja(
        'aislante-derecha',
        [(hueco1 + ancho) / 2, -10, frente - fondoDetras / 2],
        [ancho - hueco1, 10, fondoDetras],
        'oxido',
      ),
      caja(
        'aislante-fondo',
        [(hueco0 + hueco1) / 2, -10, (frente - 14) / 2],
        [hueco1 - hueco0, 10, frente - 14],
        'oxido',
      ),
      caja('aislante-bajo', [(hueco0 + hueco1) / 2, -10, frente - 7], [hueco1 - hueco0, 8, 14], 'oxido', {
        tono: -0.4,
      }),
      ...(queda > 0.01
        ? [
            caja(
              'aislante-delante',
              [cx, -10 - corte * 52, frente + fondoDelante / 2],
              [ancho, 10, fondoDelante],
              'oxido',
            ),
          ]
        : []),
      caja('aletas', [0, -10, zFila - 5.6], [4.4, 10.05, 15.2], 'silicio', {
        tono: 0.2,
        copias: enFila([COLUMNA_DEL_VASO, 1, 1], [C.x, 0, 0]),
      }),
      caja('aletas-b', [(COLUMNA_DEL_VASO + 1) * C.x, -10, zFila - 5.6], [4.4, 10.05, 15.2], 'silicio', {
        tono: 0.2,
        copias: enFila([N - COLUMNA_DEL_VASO - 1, 1, 1], [C.x, 0, 0]),
      }),
      cilindro('contactos', [0, 0, zFila], [3, VASO.base, 3], 'tungsteno', {
        copias: enFila([COLUMNA_DEL_VASO - Math.round(rodeo * 5), 1, 1], [C.x, 0, 0]),
      }),
      cilindro('contactos-derecha', [COLUMNA_DEL_VASO * C.x, 0, zFila], [3, VASO.base, 3], 'tungsteno', {
        copias: enFila([N - COLUMNA_DEL_VASO, 1, 1], [C.x, 0, 0]),
      }),
      caja('palabras', [cx, 0.14, -3.5], [ancho, 3, 1.7], 'tungsteno', {
        copias: enFila([1, 1, FILA], [0, 0, C.z]),
        tono: -0.2,
      }),
      ...(
        [
          ['a', -C.x, VASO_EN[0] - rodeo * 6.5 * C.x],
          ['b', VASO_EN[0] + rodeo * 0.5 * C.x, ancho],
        ] as const
      ).map(([lado, x0, x1]) =>
        caja(
          `palabra-abierta-${lado}`,
          [(x0 + x1) / 2, 0.14, zFila - 3.5],
          [x1 - x0, 3, Math.max(1.7, grosor * 1e8)],
          'tungsteno',
          { luz: fila * 0.85 },
        ),
      ),
      caja('lineas-de-bit', [C.x / 2, 4.2, (frente - 6) / 2], [1.8, 3, frente - 6], 'cobre', {
        copias: enFila([N, 1, 1], [C.x, 0, 0]),
        tono: -0.2,
      }),
      ...(asoma === 0 ? [] : BITS).flatMap((uno, i): readonly Solido[] => {
        const x = (PRIMERA_COLUMNA + i) * C.x;
        const lleno = uno === 1 ? carga * asoma : 0;
        return [
          {
            id: `vaso-${i}`,
            forma: 'vaso',
            en: [x, VASO.base, zFila],
            mide: [VASO.ancho, VASO.alto, VASO.ancho],
            pared: 0.55,
            material: 'electrodo',
            lleno,
            pieza: 'condensador',
            luz: lleno > 0 ? 1 : 0,
          },
          caja(`bit-${i}`, [x + C.x / 2, 4.25, (frente - 6) / 2], [1.9, 3.1, frente - 5.8], 'cobre', {
            luz: uno === 1 ? bit : 0,
          }),
        ];
      }),
      ...vecinas.map((c) =>
        cilindro(
          `vecina-${c}`,
          [c * C.x, VASO.base + 0.6, zFila],
          [5.1, (VASO.alto - 2) * carga, 5.1],
          'dato',
          { luz: 0.22 },
        ),
      ),
      ...vasos,
    ],
  };
}
