/**
 * Dos objetos en su sitio, con la plantilla de su tipo encima y lo que se lee a través de ella.
 *
 * Todo es de papel, porque un tipo, un nombre o un valor no tienen cuerpo. La memoria es una tira de cartón con
 * veinticuatro casillas. Cada objeto es una bandeja que ocupa ocho, y cada tipo, una hoja con una ventana por cada
 * grupo de bits que cuenta. Al bajarla, el relleno queda tapado. Los bytes salen del mismo cálculo que usa el
 * instrumento `ins-bytes-de-un-valor`.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel. En una
 * hoja puesta de pie, lo que en su plano está en z = −3 queda a tres unidades del suelo.
 */
import {
  comoTexto,
  escribir,
  papelDelBit,
  TIPOS,
} from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import type { PapelDeUnBit } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';

export interface Estado {
  /** Si `v` es −0 o 0. */
  readonly negativo: boolean;
  /** Lo que vale cada uno de los tres bytes de relleno, de 0 a 255. */
  readonly relleno: number;
  /** De 0 a 1: cuánto han bajado las plantillas hacia los bytes. */
  readonly bajada: number;
}

export const INICIAL: Estado = { negativo: true, relleno: 0xaa, bajada: 0 };

type Punto = readonly [x: number, y: number, z: number];
type TipoDibujado = 'particula' | 'double';

export const ANCHO_DE_CASILLA = 2;
const ANCHO_DE_BIT = ANCHO_DE_CASILLA / 8;
const CASILLAS = 24;
const BYTES_DE_OBJETO = 8;
const ANCHO_DE_OBJETO = BYTES_DE_OBJETO * ANCHO_DE_CASILLA;
/** El borde izquierdo de cada objeto. La tira está centrada en el origen. */
const EMPIEZA = { particula: -CASILLAS, double: -CASILLAS + ANCHO_DE_OBJETO } as const;
const FILA_DE_BITS = -0.75;
const FILA_DE_CIFRAS = 0.55;
const ARRIBA = 6;
const ABAJO = 1.35;

/** El centro de un bit, contando desde el borde izquierdo de su objeto. El que más pesa va a la izquierda. */
export const xDelBit = (byte: number, bit: number): number =>
  byte * ANCHO_DE_CASILLA + (7.5 - bit) * ANCHO_DE_BIT;

const PIEZA_DE_V = { signo: 'signo', exponente: 'exponente', fraccion: 'fraccion' } as const;

function piezaDelBit(tipo: TipoDibujado, byte: number, bit: number): string {
  if (tipo === 'particula') return byte === 0 ? 'color' : byte < 4 ? 'relleno' : 'x';
  const papel: PapelDeUnBit = papelDelBit('double', byte, bit);
  return papel === 'signo' || papel === 'exponente' ? PIEZA_DE_V[papel] : PIEZA_DE_V.fraccion;
}

interface Grupo {
  readonly pieza: string;
  readonly cuenta: boolean;
  /** Cada bit, de izquierda a derecha. */
  readonly bits: readonly { readonly byte: number; readonly bit: number }[];
}

/** Los bits seguidos que son de la misma pieza, de izquierda a derecha. */
function grupos(tipo: TipoDibujado): readonly Grupo[] {
  const todos = Array.from({ length: TIPOS[tipo].mide * 8 }, (_, lugar) => ({
    byte: Math.floor(lugar / 8),
    bit: 7 - (lugar % 8),
  }));
  return todos.reduce<readonly Grupo[]>((hechos, { byte, bit }) => {
    const pieza = piezaDelBit(tipo, byte, bit);
    const ultimo = hechos.at(-1);
    if (ultimo?.pieza === pieza)
      return [...hechos.slice(0, -1), { ...ultimo, bits: [...ultimo.bits, { byte, bit }] }];
    return [...hechos, { pieza, cuenta: papelDelBit(tipo, byte, bit) !== 'relleno', bits: [{ byte, bit }] }];
  }, []);
}

export interface Ventana {
  readonly pieza: string;
  readonly desde: number;
  readonly hasta: number;
}

const MARCO = ANCHO_DE_BIT * 0.1;

/** Los huecos de la plantilla de un tipo, contando desde el borde izquierdo de su objeto. */
export const ventanasSobre = (tipo: TipoDibujado): readonly Ventana[] =>
  grupos(tipo).flatMap(({ pieza, cuenta, bits }) => {
    const [primero, ultimo] = [bits[0], bits.at(-1)];
    if (!cuenta || primero === undefined || ultimo === undefined) return [];
    return [
      {
        pieza,
        desde: xDelBit(primero.byte, primero.bit) - ANCHO_DE_BIT / 2 + MARCO,
        hasta: xDelBit(ultimo.byte, ultimo.bit) + ANCHO_DE_BIT / 2 - MARCO,
      },
    ];
  });

const rectangulo = (
  desde: number,
  hasta: number,
  atras: number,
  delante: number,
): readonly (readonly [number, number])[] => [
  [desde, atras],
  [hasta, atras],
  [hasta, delante],
  [desde, delante],
];

const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

const TIRA = [
  {
    id: 'tira',
    pieza: 'almacenamiento',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [CASILLAS * ANCHO_DE_CASILLA + 1, 0.3, 4.4],
    material: 'carton',
    turno: 0,
  },
] as const;

const NOMBRE = { particula: 'p', double: 'v' } as const;

/** La bandeja de un objeto, sus ocho casillas y sus 64 bits. */
function objeto(tipo: TipoDibujado, sitio: readonly number[]) {
  const izquierda = EMPIEZA[tipo];
  const pieza = NOMBRE[tipo];
  const primeraCasilla = tipo === 'particula' ? 0 : BYTES_DE_OBJETO;
  return [
    {
      id: `bandeja-${pieza}`,
      pieza,
      forma: 'caja' as const,
      en: [izquierda + ANCHO_DE_OBJETO / 2, 0.3, 0] as const,
      mide: [ANCHO_DE_OBJETO - 0.1, 0.15, 3.4] as const,
      material: 'papel' as const,
      tono: tipo === 'particula' ? -0.2 : -0.5,
      aparte: [0, 1, 0] as const,
      turno: 0.2,
    },
    ...sitio.map((byte, lugar) => ({
      id: `byte-${String(primeraCasilla + lugar)}`,
      pieza: tipo === 'particula' ? piezaDelBit(tipo, lugar, 0) : 'v',
      forma: 'caja' as const,
      en: [izquierda + (lugar + 0.5) * ANCHO_DE_CASILLA, 0.45, 0] as const,
      mide: [ANCHO_DE_CASILLA * 0.95, 0.4, 2.8] as const,
      material: 'papel' as const,
      tono: papelDelBit(tipo, lugar, 0) === 'relleno' ? -0.6 : 0.2,
      impresos: [
        { texto: enHexadecimal(byte), en: [0, FILA_DE_CIFRAS] as const, cuerpo: 1, letra: 'codigo' as const },
      ],
      aparte: [0, 2.2, 0] as const,
      turno: 0.35,
    })),
    ...grupos(tipo).map((grupo, lugar) => {
      const primero = grupo.bits[0] ?? { byte: 0, bit: 7 };
      return {
        id: `bits-${pieza}-${String(lugar)}`,
        pieza: grupo.pieza,
        forma: 'caja' as const,
        en: [izquierda + xDelBit(primero.byte, primero.bit), 0.85, FILA_DE_BITS] as const,
        mide: [ANCHO_DE_BIT * 0.7, 0.2, 0.7] as const,
        material: 'papel' as const,
        copias: {
          cuantas: [grupo.bits.length, 1, 1] as const,
          paso: [ANCHO_DE_BIT, 0, 0] as const,
          luces: Uint8Array.from(grupo.bits, ({ byte, bit }) => (((sitio[byte] ?? 0) >> bit) & 1) * 255),
        },
        aparte: [0, 3.4, 0] as const,
        turno: 0.5,
      };
    }),
  ];
}

const LIBRES = Array.from({ length: CASILLAS - 2 * BYTES_DE_OBJETO }, (_, lugar) => ({
  id: `byte-${String(2 * BYTES_DE_OBJETO + lugar)}`,
  pieza: 'libre',
  forma: 'caja' as const,
  en: [(lugar + 0.5) * ANCHO_DE_CASILLA + CASILLAS - ANCHO_DE_OBJETO, 0.3, 0] as const,
  mide: [ANCHO_DE_CASILLA * 0.95, 0.15, 2.8] as const,
  material: 'carton' as const,
  tono: 0.3,
  impresos: [],
  turno: 0.35,
}));

const ROTULOS: Readonly<Record<string, string>> = {
  color: 'char',
  x: 'int x',
  signo: '±',
  exponente: 'exp.',
  fraccion: 'fracción',
};

const PLANTILLA = { particula: 'tipo-de-p', double: 'tipo-de-v' } as const;
const VALOR = { particula: 'valor-de-p', double: 'valor-de-v' } as const;

/** La hoja de un tipo, a la altura que le toca, y la tarjeta con lo que se lee por sus ventanas. */
function lectura(tipo: TipoDibujado, sitio: readonly number[], bajada: number) {
  const izquierda = EMPIEZA[tipo];
  const centro = izquierda + ANCHO_DE_OBJETO / 2;
  const altura = ARRIBA + (ABAJO - ARRIBA) * Math.min(Math.max(bajada, 0), 1);
  const ventanas = ventanasSobre(tipo);
  const mira: Punto = [centro, 4.5, -7];
  return [
    {
      id: PLANTILLA[tipo],
      pieza: PLANTILLA[tipo],
      forma: 'hoja' as const,
      en: [izquierda, altura, 0] as const,
      hoja: {
        contorno: rectangulo(0, ANCHO_DE_OBJETO, -1.8, 2.2),
        huecos: ventanas.map(({ desde, hasta }) =>
          rectangulo(desde, hasta, FILA_DE_BITS - 0.45, FILA_DE_BITS + 0.45),
        ),
        impresos: [
          ...ventanas
            .filter(({ desde, hasta, pieza }) => hasta - desde > 1.5 || pieza === 'signo')
            .map(({ desde, hasta, pieza }) => ({
              texto: ROTULOS[pieza] ?? pieza,
              en: [(desde + hasta) / 2, 0.2] as const,
              cuerpo: 0.55,
              letra: 'codigo' as const,
            })),
          {
            texto: tipo === 'particula' ? 'struct particula' : 'double',
            en: [ANCHO_DE_OBJETO / 2, 1.5] as const,
            cuerpo: 0.9,
            letra: 'codigo' as const,
          },
        ],
      },
      material: 'papel' as const,
      tono: tipo === 'particula' ? 0.3 : 0.5,
      aparte: [0, 4.5, 0] as const,
      turno: 0.65,
    },
    {
      id: VALOR[tipo],
      pieza: VALOR[tipo],
      forma: 'hoja' as const,
      en: [centro, 2.5, -7] as const,
      giro: [90, 0, 0] as const,
      hoja: {
        contorno: rectangulo(-5, 5, -4, 0),
        impresos: [
          { texto: comoTexto(tipo, sitio), en: [0, -2] as const, cuerpo: tipo === 'double' ? 2.2 : 1.3 },
        ],
      },
      material: 'papel' as const,
      aparte: [0, 5, -3] as const,
      turno: 0.8,
    },
    {
      id: `hilo-${VALOR[tipo]}`,
      pieza: VALOR[tipo],
      forma: 'hilo' as const,
      en: [centro, altura, -1.8] as const,
      hasta: mira,
      radio: 0.06,
      arco: 0.5,
      material: 'papel' as const,
      turno: 0.8,
    },
  ];
}

/** Una etiqueta atada con un hilo a la bandeja de su objeto. */
function nombre(tipo: TipoDibujado) {
  const x = EMPIEZA[tipo] + 1.6;
  const letra = NOMBRE[tipo];
  return [
    {
      id: `nombre-${letra}`,
      pieza: `nombre-${letra}`,
      forma: 'hoja' as const,
      en: [x, 0, 5.4] as const,
      giro: [90, 0, 0] as const,
      hoja: {
        contorno: [
          [-1.3, 0],
          [-1.3, -1.9],
          [-0.7, -2.6],
          [0.7, -2.6],
          [1.3, -1.9],
          [1.3, 0],
        ] as const,
        huecos: [rectangulo(-0.15, 0.15, -2.35, -2.05)],
        impresos: [{ texto: letra, en: [0, -0.95] as const, cuerpo: 1.4, letra: 'codigo' as const }],
      },
      material: 'papel' as const,
      aparte: [-1, 0, 3] as const,
      turno: 0.1,
    },
    {
      id: `hilo-de-${letra}`,
      pieza: `nombre-${letra}`,
      forma: 'hilo' as const,
      en: [x, 2.2, 5.4] as const,
      hasta: [x, 0.45, 1.7] as const,
      radio: 0.05,
      arco: 0.4,
      material: 'papel' as const,
      turno: 0.1,
    },
  ];
}

const tarjeta = (id: 'memcmp' | 'igual', texto: string, en: Punto, aparte: Punto) => ({
  id,
  pieza: id,
  forma: 'hoja' as const,
  en,
  giro: [90, 0, 0] as const,
  hoja: {
    contorno: rectangulo(-2.8, 2.8, -2.4, 0),
    impresos: [{ texto, en: [0, -1.2] as const, cuerpo: 1.1, letra: 'codigo' as const }],
  },
  material: 'carton' as const,
  aparte,
  turno: 0.95,
});

const hiloDe = (id: 'memcmp' | 'igual', numero: number, en: Punto, hasta: Punto) => ({
  id: `hilo-${id}-${String(numero)}`,
  pieza: id,
  forma: 'hilo' as const,
  en,
  hasta,
  radio: 0.06,
  arco: 0.8,
  material: 'papel' as const,
  turno: 0.95,
});

/** `memcmp` se ata a las bandejas, donde están los bytes. `==` se ata a la tarjeta del valor. */
const PREGUNTAS = [
  tarjeta('memcmp', 'memcmp', [-8, 0, 8.5], [0, 0, 3]),
  hiloDe('memcmp', 0, [-8, 2.4, 8.5], [-12, 0.45, 1.7]),
  hiloDe('memcmp', 1, [-8, 2.4, 8.5], [-4, 0.45, 1.7]),
  tarjeta('igual', '==', [15, 2.5, -7], [3, 3, -3]),
  hiloDe('igual', 0, [12.2, 4.5, -7], [5, 4.5, -7]),
];

/** Lo que guarda cada objeto en este estado. */
function bytes({ negativo, relleno }: Estado) {
  return {
    particula: escribir('particula', [0x72, 7]).map((byte, lugar) =>
      lugar > 0 && lugar < 4 ? relleno & 0xff : byte,
    ),
    double: escribir('double', [negativo ? -0 : 0]),
  };
}

export function montaje(estado: Estado) {
  const { particula, double } = bytes(estado);
  return {
    metros: 0.01,
    pose: { mira: [0, 2, -1] as const, distancia: 62, grados: -22, altura: 34 },
    solidos: [
      ...TIRA,
      ...objeto('particula', particula),
      ...objeto('double', double),
      ...LIBRES,
      ...lectura('particula', particula, estado.bajada),
      ...lectura('double', double, estado.bajada),
      ...nombre('particula'),
      ...nombre('double'),
      ...PREGUNTAS,
    ],
  };
}
