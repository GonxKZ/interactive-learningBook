/**
 * Una comparación y dos saltos, con cuatro banderas de verdad.
 *
 * El resultado y las banderas los calcula la ALU de `ins-paso-a-paso`, que está comprobada contra un procesador, y
 * si se salta lo dice su misma función. Aquí solo se colocan. Una bandera que vale 1 está izada. Como en las otras
 * láminas de estos capítulos, el cobre es un registro.
 */
import { restar, seCumple } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';
import type { Banderas } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';
import { CONDICIONES } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Salto = 'jg' | 'ja';
export interface Estado {
  /** Lo que hay en `dil` y en `sil`, de 0 a 255. */
  readonly a: number;
  readonly b: number;
  /** El salto que lleva el programa. El otro también se dibuja, con lo que haría. */
  readonly salto: Salto;
}

const estado = (a: number, b: number, salto: Salto): Estado => ({ a: a & 0xff, b: b & 0xff, salto });
const repetir = (cuantas: number, uno: Estado): readonly Estado[] =>
  Array.from({ length: cuantas }, () => uno);

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'con-signo': repetir(7, estado(-1, 1, 'jg')),
  'sin-signo': repetir(5, estado(-1, 1, 'ja')),
  desborde: repetir(5, estado(-128, 1, 'jg')),
  'sin-banderas': repetir(2, estado(5, 3, 'jg')),
};
export const DE_PARTIDA = estado(-1, 1, 'jg');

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
const xDelBit = (bit: number): number => PALABRA_X + (3.5 - bit);

const TURNOS = { bits: 0, banderas: 0.25, saltos: 0.5, alu: 0.75, riscv: 1 } as const;

const hilo = (id: string, pieza: string, en: V3, hasta: V3, luz = 0, arco = 0.8): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.07,
  arco,
  material: 'cobre',
  luz,
});

/** Ocho bits sobre una peana, con lo que valen con signo y sin él escrito al lado. */
function palabra(pieza: 'dil' | 'sil' | 'resultado', byte: number, sube: number): readonly Solido[] {
  const suelo = pieza === 'resultado' ? 0 : SOPORTE;
  const suyo = { pieza, aparte: [0, sube, 0], turno: TURNOS.bits } as const;
  return [
    {
      id: `peana-${pieza}`,
      ...suyo,
      forma: 'caja',
      en: [PALABRA_X, suelo, Z[pieza]],
      mide: [16, PEANA, 1.7],
      material: pieza === 'resultado' ? 'carton' : 'cobre',
      impresos: [
        ...(pieza === 'resultado'
          ? []
          : [{ texto: pieza, en: [-6.2, 0] as const, cuerpo: 0.7, letra: 'codigo' as const }]),
        { texto: `con signo ${escrito(conSigno(byte))}`, en: [6.1, -0.36], cuerpo: 0.42 },
        { texto: `sin signo ${byte}`, en: [6.1, 0.36], cuerpo: 0.42 },
      ],
    },
    ...Array.from({ length: 8 }, (_, lugar): Solido => {
      const bit = 7 - lugar;
      const vale = (byte >> bit) & 1;
      return {
        id: `${pieza}-bit-${bit}`,
        ...suyo,
        forma: 'caja',
        en: [xDelBit(bit), suelo + PEANA, Z[pieza]],
        mide: [TACO.ancho, vale === 1 ? TACO.uno : TACO.cero, TACO.fondo],
        material: 'papel',
        luz: vale,
        impresos: [{ texto: String(vale), en: [0, 0], cuerpo: 0.62, letra: 'codigo' }],
      };
    }),
  ];
}

const BANDERAS = [
  { pieza: 'zf', rotulo: 'ZF', x: -6.6 },
  { pieza: 'sf', rotulo: 'SF', x: -3.2 },
  { pieza: 'of', rotulo: 'OF', x: 0.2 },
  { pieza: 'cf', rotulo: 'CF', x: 3.6 },
] as const;
type Bandera = (typeof BANDERAS)[number]['pieza'];
const xDeLaBandera = (cual: Bandera): number => BANDERAS.find(({ pieza }) => pieza === cual)?.x ?? 0;
const MASTIL = 3.4;

function banderas(valen: Banderas): readonly Solido[] {
  return [
    {
      id: 'zocalo-de-banderas',
      pieza: 'banderas',
      forma: 'caja',
      en: [PALABRA_X, 0, Z.banderas],
      mide: [14, 0.3, 1.9],
      material: 'ceramica',
    },
    ...BANDERAS.flatMap(({ pieza, rotulo, x }): readonly Solido[] => {
      const vale = valen[pieza] ? 1 : 0;
      const suyo = { pieza, aparte: [0, 2.4, 0], turno: TURNOS.banderas } as const;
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
          impresos: [{ texto: `${rotulo} ${vale}`, en: [0, 0], cuerpo: 0.5, letra: 'codigo' }],
        },
      ];
    }),
  ];
}

const SALTOS = [
  { pieza: 'jg', x: -3.4, mira: ['zf', 'sf', 'of'] },
  { pieza: 'ja', x: 2.8, mira: ['cf', 'zf'] },
] as const satisfies readonly { pieza: Salto; x: number; mira: readonly Bandera[] }[];

function saltos(uno: Estado): readonly Solido[] {
  const valen = banderasDe(uno);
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
      const suyo = { pieza, aparte: [0, 1.6, 0], turno: TURNOS.saltos } as const;
      return [
        {
          id: `bloque-${pieza}`,
          ...suyo,
          forma: 'caja',
          en: [x, 0.12, Z.saltos],
          mide: [3.6, 0.9, 1.7],
          material: 'tungsteno',
          luz: salta(uno, pieza) ? 1 : 0,
          impresos: [
            { texto: pieza, en: [0, -0.3], cuerpo: 0.7, tinta: 'claro', letra: 'codigo' },
            { texto: salta(uno, pieza) ? 'salta' : 'no salta', en: [0, 0.45], cuerpo: 0.42, tinta: 'claro' },
          ],
        },
        ...mira.map((cual): Solido => {
          const desvio = (mira.findIndex((otra) => otra === cual) - (mira.length - 1) / 2) * 0.9;
          return hilo(
            `hilo-${cual}-${pieza}`,
            pieza,
            [xDeLaBandera(cual) + 0.6, 0.42, Z.banderas + 0.85],
            [x + desvio, 1.02, Z.saltos - 0.8],
            valen[cual] ? 1 : 0,
          );
        }),
      ];
    }),
  ];
}

/** Las cuatro líneas del programa, y la bola que marca por dónde se sigue. */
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
  const [x, z] = seSalta ? [2.6, Z.programa + 1.4] : [-5.6, Z.programa + 1.4];
  return [
    tira('linea-comparar', 'alu', 'cmpb %sil, %dil', -5.6, Z.programa - 0.6),
    tira('linea-salto', 'saltos', `${uno.salto} destino`, 2.6, Z.programa - 0.6),
    tira('linea-siguiente', 'siguiente', 'la siguiente', -5.6, Z.programa + 1.4),
    tira('linea-destino', 'destino', 'destino:', 2.6, Z.programa + 1.4),
    {
      id: 'bola-del-contador',
      pieza: 'rip',
      forma: 'esfera',
      en: [x - 2.7, 0.16, z],
      mide: [0.7, 0.7, 0.7],
      material: 'oro',
      luz: 1,
    },
    hilo('hilo-del-contador', 'rip', [elSalto?.x ?? 0, 0.6, Z.saltos + 0.85], [x - 2.7, 0.86, z], 1, 1.2),
  ];
}

const RISCV_X = 11;
function deRiscv(uno: Estado): readonly Solido[] {
  const salto = saltaEnRiscv(uno);
  const suyo = { pieza: 'blt', aparte: [2.4, 1.2, 0], turno: TURNOS.riscv } as const;
  return [
    {
      id: 'bloque-blt',
      ...suyo,
      forma: 'caja',
      en: [RISCV_X, 0, Z.alu],
      mide: [5, 0.9, 3.4],
      material: 'electrodo',
      luz: salto ? 1 : 0,
      impresos: [
        { texto: 'RISC-V', en: [0, -1.05], cuerpo: 0.5, tinta: 'claro' },
        { texto: 'blt a1, a0', en: [0, 0], cuerpo: 0.56, tinta: 'claro', letra: 'codigo' },
        { texto: salto ? 'salta' : 'no salta', en: [0, 1], cuerpo: 0.46, tinta: 'claro' },
      ],
    },
    ...(['dil', 'sil'] as const).map((cual, lugar): Solido =>
      hilo(
        `hilo-${cual}-blt`,
        'blt',
        [PALABRA_X + 8, SOPORTE + PEANA, Z[cual]],
        [RISCV_X - 1 + 2 * lugar, 0.9, Z.alu - 1.6],
        0,
        1.4,
      ),
    ),
  ];
}

const DE_LA_ALU: readonly Solido[] = [
  {
    id: 'alu',
    pieza: 'alu',
    forma: 'caja',
    en: [PALABRA_X, 0, Z.alu],
    mide: [9, 1.2, 1.9],
    material: 'silicio',
    aparte: [0, 1.8, 0],
    turno: TURNOS.alu,
    impresos: [{ texto: 'dil − sil', en: [0, 0], cuerpo: 0.7, tinta: 'claro', letra: 'codigo' }],
  },
  ...(['dil', 'sil'] as const).map((cual, lugar): Solido =>
    hilo(
      `hilo-${cual}-alu`,
      'alu',
      [PALABRA_X - 1.5 + 3 * lugar, SOPORTE + PEANA, Z[cual] + 0.8],
      [PALABRA_X - 1.5 + 3 * lugar, 1.2, Z.alu - 0.8],
    ),
  ),
  hilo('hilo-alu-resultado', 'alu', [PALABRA_X, 1.1, Z.alu + 0.9], [PALABRA_X, PEANA, Z.resultado - 0.8]),
];

/** Lo que baja del resultado y de la ALU a cada bandera. */
const aLasBanderas = (valen: Banderas): readonly Solido[] =>
  BANDERAS.map(({ pieza, x }) =>
    hilo(
      `hilo-a-${pieza}`,
      pieza,
      pieza === 'zf' || pieza === 'sf'
        ? [pieza === 'sf' ? xDelBit(7) : xDelBit(4), PEANA, Z.resultado + 0.8]
        : [PALABRA_X + (pieza === 'cf' ? 4 : 3), 0.9, Z.alu + 0.9],
      [x, 0.3, Z.banderas - 0.8],
      valen[pieza] ? 1 : 0,
      1,
    ),
  );

export const montaje = (uno: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [1, 0, 0.6], distancia: 40, grados: -8, altura: 48 },
  solidos: [
    {
      id: 'soporte-de-operandos',
      pieza: 'operandos',
      forma: 'caja',
      en: [PALABRA_X, 0, (Z.dil + Z.sil) / 2],
      mide: [16.8, SOPORTE, 4.8],
      material: 'carton',
    },
    ...palabra('dil', uno.a, 3.6),
    ...palabra('sil', uno.b, 2.4),
    ...DE_LA_ALU,
    ...palabra('resultado', Number(cuentaDe(uno).resultado), 1.2),
    ...aLasBanderas(banderasDe(uno)),
    ...banderas(banderasDe(uno)),
    ...saltos(uno),
    ...programa(uno),
    ...deRiscv(uno),
  ],
});
