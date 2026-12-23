/**
 * Una comparación y dos saltos, con cuatro banderas de verdad.
 *
 * El resultado y las banderas los calcula la ALU de `ins-paso-a-paso`, que está comprobada contra un procesador, y
 * si se salta lo dice su misma función. Aquí solo se colocan. Una bandera que vale 1 está izada. Como en las otras
 * láminas de estos capítulos, el cobre es un registro.
 *
 * Las banderas van en el orden en el que ningún hilo pisa a otro. A la derecha está cada línea del programa al lado
 * de lo que hace. Mientras se cuenta, cada cosa ocurre en su paso: el resultado no está hasta que se resta, y una
 * bandera no se iza ni lleva número hasta que se habla de ella. Al despiezar, cada pieza se lleva los hilos que le llegan, como un aparato con sus cables.
 */
import { restar, seCumple } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';
import type { Banderas } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';
import { CONDICIONES } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Salto = 'jg' | 'ja';
type Bandera = 'of' | 'sf' | 'zf' | 'cf';
/** Lo que puede haber ocurrido ya: la resta, cada bandera, la decisión de los saltos, el salto y la de RISC-V. */
export type Hecho = 'resta' | Bandera | 'decision' | 'salto' | 'riscv';
export interface Estado {
  /** Lo que hay en `dil` y en `sil`, de 0 a 255. */
  readonly a: number;
  readonly b: number;
  /** El salto que lleva el programa. El otro también se dibuja, con lo que haría. */
  readonly salto: Salto;
  /** Hasta dónde se ha llegado. Lo que no está aquí todavía no se ve. */
  readonly hecho: readonly Hecho[];
}

const comparar =
  (a: number, b: number, salto: Salto) =>
  (...hecho: readonly Hecho[]): Estado => ({ a: a & 0xff, b: b & 0xff, salto, hecho });
const LAS_CUATRO = ['resta', 'of', 'sf', 'zf', 'cf'] as const;
const MENOS_UNO = comparar(-1, 1, 'jg');
const MENOS_UNO_SIN_SIGNO = comparar(-1, 1, 'ja');
const EL_MENOR = comparar(-128, 1, 'jg');
const CINCO_Y_TRES = comparar(5, 3, 'jg');

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'con-signo': [
    MENOS_UNO(),
    MENOS_UNO(),
    MENOS_UNO('resta'),
    MENOS_UNO('resta', 'sf'),
    MENOS_UNO('resta', 'sf', 'of'),
    MENOS_UNO(...LAS_CUATRO, 'decision'),
    MENOS_UNO(...LAS_CUATRO, 'decision', 'salto'),
  ],
  'sin-signo': [
    MENOS_UNO_SIN_SIGNO(),
    MENOS_UNO_SIN_SIGNO('resta', 'cf'),
    MENOS_UNO_SIN_SIGNO('resta', 'cf', 'zf'),
    MENOS_UNO_SIN_SIGNO(...LAS_CUATRO, 'decision'),
    MENOS_UNO_SIN_SIGNO(...LAS_CUATRO, 'decision', 'salto'),
  ],
  desborde: [
    EL_MENOR(),
    EL_MENOR('resta'),
    EL_MENOR('resta', 'sf'),
    EL_MENOR('resta', 'sf', 'of'),
    EL_MENOR(...LAS_CUATRO, 'decision', 'salto'),
  ],
  // Las banderas no se mueven, y es de lo que se trata.
  'sin-banderas': [CINCO_Y_TRES(), CINCO_Y_TRES('riscv')],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

/** En el papel ya ha ocurrido todo. */
export const REPOSO: Estado = MENOS_UNO(...LAS_CUATRO, 'decision', 'salto', 'riscv');
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const cuentaDe = ({ a, b }: Estado): ReturnType<typeof restar> => restar(BigInt(a), BigInt(b), false, 1);
export const banderasDe = (uno: Estado): Banderas => cuentaDe(uno).banderas;
/** Si ese salto se daría con las banderas que deja la comparación. */
export const salta = (uno: Estado, cual: Salto): boolean =>
  seCumple(CONDICIONES.indexOf(cual.slice(1)), banderasDe(uno));

const conSigno = (byte: number): number => (byte > 127 ? byte - 256 : byte);
/** El de RISC-V, con signo y sin banderas: `a0` hace de `dil` y `a1` de `sil`. */
export const saltaEnRiscv = ({ a, b }: Estado): boolean => conSigno(b) < conSigno(a);
const escrito = (numero: number): string => String(numero).replace('-', '−');

/* ---- Medidas, en centímetros de papel. Los datos bajan de atrás hacia delante ---- */

const TACO = { ancho: 0.86, fondo: 1, uno: 0.6, cero: 0.22 } as const;
const PEANA = 0.24;
/** La plancha de cartón que hay debajo de los dos registros. */
const SOPORTE = 0.12;
const Z = {
  dil: -10.4,
  sil: -8,
  alu: -4.8,
  resultado: -1.6,
  banderas: 2.4,
  saltos: 6.6,
  programa: 10.4,
} as const;
const PALABRA_X = -1.5;
/** La placa de una palabra, contada desde sus bits. Sale más por la derecha, que es donde van las dos lecturas. */
const PLACA = { centro: 1.72, ancho: 17.7 } as const;
/** El papel con lo que vale una palabra: entre su último bit y el hilo que sale por la derecha. */
const VALOR = { x: 7.4, mide: [5.5, 1.58] } as const;
/** La columna del programa y de RISC-V. */
const DERECHA_X = 12.3;
const xDelBit = (bit: number): number => PALABRA_X + (3.5 - bit);

/**
 * Lo que suben el resultado, las banderas y los saltos. Lo mismo los tres: así ni una bandera izada tapa los bits que
 * tiene detrás, ni un hilo el nombre de la bandera de la que sale.
 */
const SUBEN_JUNTOS: V3 = [0, 1.2, 0];
const TURNOS = { bits: 0, banderas: 0.25, saltos: 0.5, alu: 0.75, riscv: 1 } as const;

/** De quién es un sólido y cómo se aparta con él. */
type Suyo = Pick<Solido, 'pieza' | 'aparte' | 'turno'>;

const hilo = (id: string, suyo: Suyo, en: V3, hasta: V3, luz = 0, arco = 0.8): Solido => ({
  id,
  ...suyo,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.07,
  arco,
  material: 'cobre',
  luz,
});

/** Lo que hay escrito encima de un bloque, en papel: se lee igual con luz y sin ella. */
const letrero = (
  id: string,
  suyo: Suyo,
  en: V3,
  [ancho, fondo]: readonly [number, number],
  impresos: NonNullable<Solido['impresos']>,
): Solido => ({ id, ...suyo, forma: 'caja', en, mide: [ancho, 0.1, fondo], material: 'papel', impresos });

/** Ocho bits sobre una peana, con lo que valen con signo y sin él escrito al lado. `null` si todavía no se sabe. */
function palabra(pieza: 'dil' | 'sil' | 'resultado', byte: number | null, sube: number): readonly Solido[] {
  const suelo = pieza === 'resultado' ? 0 : SOPORTE;
  const suyo = { pieza, aparte: [0, sube, 0], turno: TURNOS.bits } as const;
  return [
    {
      id: `peana-${pieza}`,
      ...suyo,
      forma: 'caja',
      en: [PALABRA_X + PLACA.centro, suelo, Z[pieza]],
      mide: [PLACA.ancho, PEANA, 1.7],
      material: pieza === 'resultado' ? 'carton' : 'cobre',
      impresos:
        pieza === 'resultado'
          ? []
          : [{ texto: pieza, en: [-5.9 - PLACA.centro, 0], cuerpo: 0.74, letra: 'codigo' }],
    },
    letrero(
      `valor-${pieza}`,
      suyo,
      [PALABRA_X + VALOR.x, suelo + PEANA, Z[pieza]],
      VALOR.mide,
      byte === null
        ? []
        : [
            { texto: `con signo ${escrito(conSigno(byte))}`, en: [0, -0.4], cuerpo: 0.74 },
            { texto: `sin signo ${byte}`, en: [0, 0.4], cuerpo: 0.74 },
          ],
    ),
    ...Array.from({ length: 8 }, (_, lugar): Solido => {
      const bit = 7 - lugar;
      const vale = ((byte ?? 0) >> bit) & 1;
      return {
        id: `${pieza}-bit-${bit}`,
        ...suyo,
        forma: 'caja',
        en: [xDelBit(bit), suelo + PEANA, Z[pieza]],
        mide: [TACO.ancho, vale === 1 ? TACO.uno : TACO.cero, TACO.fondo],
        material: 'papel',
        luz: vale,
        impresos: byte === null ? [] : [{ texto: String(vale), en: [0, 0], cuerpo: 0.74, letra: 'codigo' }],
      };
    }),
  ];
}

const BANDERAS = [
  { pieza: 'of', rotulo: 'OF', x: -8 },
  { pieza: 'sf', rotulo: 'SF', x: -5 },
  { pieza: 'zf', rotulo: 'ZF', x: -1.6 },
  { pieza: 'cf', rotulo: 'CF', x: 2.58 },
] as const satisfies readonly { pieza: Bandera; rotulo: string; x: number }[];
/** Si ya se ha visto que vale 1. */
const izada = (uno: Estado, cual: Bandera): boolean => uno.hecho.includes(cual) && banderasDe(uno)[cual];
const xDeLaBandera = (cual: Bandera): number => BANDERAS.find(({ pieza }) => pieza === cual)?.x ?? 0;
const MASTIL = 3;
const deLaBandera = (pieza: Bandera): Suyo => ({ pieza, aparte: SUBEN_JUNTOS, turno: TURNOS.banderas });

function banderas(uno: Estado): readonly Solido[] {
  return [
    {
      id: 'zocalo-de-banderas',
      pieza: 'banderas',
      forma: 'caja',
      en: [PALABRA_X, 0, Z.banderas],
      mide: [16, 0.3, 1.9],
      material: 'ceramica',
    },
    ...BANDERAS.flatMap(({ pieza, rotulo, x }): readonly Solido[] => {
      const vale = izada(uno, pieza) ? 1 : 0;
      const escrita = uno.hecho.includes(pieza) ? `${rotulo} ${vale}` : rotulo;
      const suyo = deLaBandera(pieza);
      return [
        {
          id: `${pieza}-mastil`,
          ...suyo,
          forma: 'cilindro',
          en: [x, 0.3, Z.banderas - 0.3],
          mide: [0.16, MASTIL, 0.16],
          material: 'aluminio',
        },
        {
          id: `${pieza}-tela`,
          ...suyo,
          forma: 'caja',
          en: [x + 0.95, 0.3 + (vale === 1 ? MASTIL - 1.15 : 0.25), Z.banderas - 0.3],
          mide: [1.7, 1.1, 0.08],
          material: 'laca',
          luz: vale,
        },
        {
          id: `${pieza}-placa`,
          ...suyo,
          forma: 'caja',
          en: [x + 0.6, 0.3, Z.banderas + 0.45],
          mide: [2.2, 0.12, 0.8],
          material: 'papel',
          impresos: [{ texto: escrita, en: [0, 0], cuerpo: 0.5, letra: 'codigo' }],
        },
      ];
    }),
  ];
}

const SALTOS = [
  { pieza: 'jg', x: -5, mira: ['of', 'sf', 'zf'] },
  { pieza: 'ja', x: 1.8, mira: ['zf', 'cf'] },
] as const satisfies readonly { pieza: Salto; x: number; mira: readonly Bandera[] }[];

function saltos(uno: Estado): readonly Solido[] {
  const decidido = uno.hecho.includes('decision');
  return [
    {
      id: 'soporte-de-saltos',
      pieza: 'saltos',
      forma: 'caja',
      en: [PALABRA_X, 0, Z.saltos],
      mide: [14, 0.12, 2.4],
      material: 'carton',
    },
    ...SALTOS.flatMap(({ pieza, x, mira }): readonly Solido[] => {
      const suyo = { pieza, aparte: SUBEN_JUNTOS, turno: TURNOS.saltos } as const;
      return [
        {
          id: `bloque-${pieza}`,
          ...suyo,
          forma: 'caja',
          en: [x, 0.12, Z.saltos],
          mide: [3.6, 0.9, 1.7],
          material: 'tungsteno',
          luz: decidido && salta(uno, pieza) ? 1 : 0,
        },
        letrero(
          `letrero-${pieza}`,
          suyo,
          [x, 1.02, Z.saltos],
          [2.6, 1.4],
          [
            { texto: pieza, en: [0, -0.28], cuerpo: 0.66, letra: 'codigo' },
            ...(decidido
              ? [{ texto: salta(uno, pieza) ? 'salta' : 'no salta', en: [0, 0.36] as const, cuerpo: 0.48 }]
              : []),
          ],
        ),
        ...mira.map((cual): Solido => {
          const desvio = (mira.findIndex((otra) => otra === cual) - (mira.length - 1) / 2) * 0.9;
          return hilo(
            `hilo-${cual}-${pieza}`,
            suyo,
            [xDeLaBandera(cual) + 0.6, 0.42, Z.banderas + 0.85],
            [x + desvio, 1.02, Z.saltos - 0.8],
            izada(uno, cual) ? 1 : 0,
            // Más alto, taparía el nombre de la bandera de la que sale.
            0.45,
          );
        }),
      ];
    }),
  ];
}

const SIGUIENTE_X = -5.2;
const DESTINO_X = 2.4;
/** A qué lado del centro de una línea va la bola: al que no tapa sus letras desde donde se mira. */
const BOLA = { delante: -2.7, detras: 2.7 } as const;
/** Las cuatro líneas del programa. Las dos últimas, debajo de los saltos. La bola está en la que toca. */
function programa(uno: Estado): readonly Solido[] {
  const elSalto = SALTOS.find(({ pieza }) => pieza === uno.salto);
  const seSalta = salta(uno, uno.salto);
  const tira = (id: string, pieza: string, texto: string, x: number, z: number): Solido => ({
    id,
    pieza,
    forma: 'caja',
    en: [x, 0, z],
    mide: [6.6, 0.16, 1.1],
    material: 'papel',
    impresos: [{ texto, en: [0, 0], cuerpo: 0.46, letra: 'codigo' }],
  });
  const haSaltado = uno.hecho.includes('salto');
  const x = haSaltado ? (seSalta ? DESTINO_X : SIGUIENTE_X) + BOLA.delante : DERECHA_X + BOLA.detras;
  const z = haSaltado ? Z.programa : uno.hecho.includes('resta') ? Z.saltos : Z.alu;
  return [
    tira('linea-comparar', 'alu', 'cmpb %sil, %dil', DERECHA_X, Z.alu),
    tira('linea-salto', 'saltos', `${uno.salto} destino`, DERECHA_X, Z.saltos),
    tira('linea-siguiente', 'siguiente', 'la siguiente', SIGUIENTE_X, Z.programa),
    tira('linea-destino', 'destino', 'destino:', DESTINO_X, Z.programa),
    {
      id: 'bola-del-contador',
      pieza: 'rip',
      forma: 'esfera',
      en: [x, 0.16, z],
      mide: [0.7, 0.7, 0.7],
      material: 'oro',
      luz: 1,
    },
    ...(haSaltado
      ? [
          hilo(
            'hilo-del-contador',
            { pieza: 'rip' },
            [elSalto?.x ?? 0, 0.12, Z.saltos + 0.85],
            [x, 0.86, z],
            1,
            1.2,
          ),
        ]
      : []),
  ];
}

/** A la altura de los dos registros, que es lo único que mira. */
const Z_DE_RISCV = (Z.dil + Z.sil) / 2;
function deRiscv(uno: Estado): readonly Solido[] {
  const salto = saltaEnRiscv(uno);
  const decidido = uno.hecho.includes('riscv');
  const suyo = { pieza: 'blt', aparte: [0, 1.6, 0], turno: TURNOS.riscv } as const;
  return [
    {
      id: 'bloque-blt',
      ...suyo,
      forma: 'caja',
      en: [DERECHA_X, 0, Z_DE_RISCV],
      mide: [5, 0.9, 3.4],
      material: 'electrodo',
      luz: decidido && salto ? 1 : 0,
    },
    letrero(
      'letrero-blt',
      suyo,
      [DERECHA_X, 0.9, Z_DE_RISCV],
      [4.2, 2.8],
      [
        { texto: 'RISC-V', en: [0, -0.9], cuerpo: 0.52 },
        { texto: 'blt a1, a0', en: [0, 0], cuerpo: 0.6, letra: 'codigo' },
        ...(decidido ? [{ texto: salto ? 'salta' : 'no salta', en: [0, 0.9] as const, cuerpo: 0.52 }] : []),
      ],
    ),
    ...(['dil', 'sil'] as const).map((cual, lugar): Solido =>
      hilo(
        `hilo-${cual}-blt`,
        suyo,
        [PALABRA_X + PLACA.centro + PLACA.ancho / 2 - 0.1, SOPORTE + PEANA, Z[cual]],
        [DERECHA_X - 2.4, 0.9, Z_DE_RISCV - 0.8 + 1.6 * lugar],
        0,
        0.6,
      ),
    ),
  ];
}

const SUYO_DE_LA_ALU: Suyo = { pieza: 'alu', aparte: [0, 1.8, 0], turno: TURNOS.alu };
/** Por dónde baja el hilo de cada registro: entre los letreros y los bits, sin pasar por encima de ninguno. */
const BAJA_POR = { dil: PALABRA_X - 4.75, sil: PALABRA_X + 4.5 } as const;
const DE_LA_ALU: readonly Solido[] = [
  {
    id: 'alu',
    ...SUYO_DE_LA_ALU,
    forma: 'caja',
    en: [PALABRA_X, 0, Z.alu],
    mide: [10.4, 1.2, 1.9],
    material: 'silicio',
  },
  letrero(
    'letrero-alu',
    SUYO_DE_LA_ALU,
    [PALABRA_X, 1.2, Z.alu],
    [5, 1.1],
    [{ texto: 'dil − sil', en: [0, 0], cuerpo: 0.7, letra: 'codigo' }],
  ),
  ...(['dil', 'sil'] as const).map((cual): Solido =>
    hilo(
      `hilo-${cual}-alu`,
      SUYO_DE_LA_ALU,
      [BAJA_POR[cual], SOPORTE + PEANA, Z[cual] + 0.8],
      [BAJA_POR[cual], 1.2, Z.alu - 0.8],
    ),
  ),
  hilo(
    'hilo-alu-resultado',
    SUYO_DE_LA_ALU,
    [PALABRA_X, 1.1, Z.alu + 0.9],
    [PALABRA_X, PEANA, Z.resultado - 0.8],
  ),
];

/** De dónde sale cada bandera: dos, del resultado, y dos, de los acarreos que la ALU no deja en ningún sitio. */
const DE_DONDE: Readonly<Record<Bandera, V3>> = {
  of: [PALABRA_X - 4.8, 0.9, Z.alu + 0.9],
  sf: [xDelBit(7), PEANA, Z.resultado + 0.8],
  zf: [PALABRA_X, PEANA, Z.resultado + 0.8],
  cf: [PALABRA_X + 4.08, 0.9, Z.alu + 0.9],
};
/** Lo que baja del resultado y de la ALU a cada bandera. */
const aLasBanderas = (uno: Estado): readonly Solido[] =>
  BANDERAS.map(({ pieza, x }) =>
    hilo(
      `hilo-a-${pieza}`,
      deLaBandera(pieza),
      DE_DONDE[pieza],
      [x, 0.3, Z.banderas - 0.8],
      izada(uno, pieza) ? 1 : 0,
      1,
    ),
  );

export const montaje = (uno: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [3.3, 0, 0.3], distancia: 52, grados: -6, altura: 54 },
  solidos: [
    {
      id: 'soporte-de-operandos',
      pieza: 'operandos',
      forma: 'caja',
      en: [PALABRA_X + PLACA.centro, 0, (Z.dil + Z.sil) / 2],
      mide: [PLACA.ancho + 0.8, SOPORTE, 4.8],
      material: 'carton',
    },
    ...palabra('dil', uno.a, 3.6),
    ...palabra('sil', uno.b, 2.4),
    ...DE_LA_ALU,
    ...palabra(
      'resultado',
      uno.hecho.includes('resta') ? Number(cuentaDe(uno).resultado) : null,
      SUBEN_JUNTOS[1],
    ),
    ...aLasBanderas(uno),
    ...banderas(uno),
    ...saltos(uno),
    ...programa(uno),
    ...deRiscv(uno),
  ],
});
