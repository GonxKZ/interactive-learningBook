/**
 * Dos objetos en su sitio, con la plantilla de su tipo encima y lo que se lee a través de ella.
 *
 * Todo es de papel, porque un tipo, un nombre o un valor no tienen cuerpo. La memoria es una tira de cartón con
 * diecinueve casillas. Cada objeto es una bandeja que ocupa ocho, y cada tipo, una hoja con una ventana por cada
 * grupo de bits que cuenta. Al bajarla, el relleno queda tapado. Los bytes salen del mismo cálculo que usa el
 * instrumento `ins-bytes-de-un-valor`.
 *
 * El motor mueve cada hilo entero. Por eso las plantillas, las tarjetas de los valores y la de `==` se levantan a la
 * vez y lo mismo, con sus hilos, y lo que está atado a las bandejas no se mueve.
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
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Si `v` es −0 o 0. */
  readonly negativo: boolean;
  /** Lo que vale cada uno de los tres bytes de relleno, de 0 a 255. */
  readonly relleno: number;
  /** De 0 a 1: cuánto han bajado las plantillas hacia los bytes. */
  readonly bajada: number;
}

/** Como está en el papel. */
export const REPOSO: Estado = { negativo: true, relleno: 0xaa, bajada: 0 };

/** Cuánto han bajado las plantillas en cada paso de cada recorrido. */
const PASOS = {
  'leer-la-posicion': [0, 0, 0.5, 1, 1, 1],
  'los-dos-ceros': [0, 0, 0, 1, 1, 1],
} as const satisfies Readonly<Record<string, readonly number[]>>;

export const estadoDelPaso = ((recorrido, paso) => ({
  ...REPOSO,
  bajada: suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso),
})) satisfies EstadoDelPaso<Estado>;

type TipoDibujado = 'particula' | 'double';

export const ANCHO_DE_CASILLA = 2;
const ANCHO_DE_BIT = ANCHO_DE_CASILLA / 8;
export const CASILLAS = 19;
const BYTES_DE_OBJETO = 8;
const ANCHO_DE_OBJETO = BYTES_DE_OBJETO * ANCHO_DE_CASILLA;
/** El borde izquierdo de cada objeto. La tira está centrada en el origen. */
const EMPIEZA = { particula: -CASILLAS, double: -CASILLAS + ANCHO_DE_OBJETO } as const;
const FILA_DE_BITS = -0.75;
const FILA_DE_CIFRAS = 0.55;
const ARRIBA = 6;
const ABAJO = 1.35;
/** Cuánto está echada hacia atrás una plantilla sin bajar. Así no les hace sombra a los bytes. */
const DETRAS = -4;

/** Lo que se levanta junto, y cuándo. */
const LO_DE_ARRIBA = { aparte: [0, 3.2, 0], turno: 0 } as const;

/** Las tarjetas se echan hacia atrás para que les dé la luz: de pie del todo, el papel sale gris. */
const INCLINACION = 60;
const SENO = Math.sin((INCLINACION * Math.PI) / 180);
const COSENO = Math.cos((INCLINACION * Math.PI) / 180);
/** El punto de una tarjeta apoyada en `pie` que está a esa altura del papel. */
const subiendo = ([x, y, z]: V3, altura: number, aUnLado = 0): V3 => [
  x + aUnLado,
  y + altura * SENO,
  z - altura * COSENO,
];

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

const TIRA: readonly Solido[] = [
  {
    id: 'tira',
    pieza: 'almacenamiento',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [CASILLAS * ANCHO_DE_CASILLA + 1, 0.3, 4.4],
    material: 'carton',
  },
];

const NOMBRE = { particula: 'p', double: 'v' } as const;

/** La bandeja de un objeto, sus ocho casillas y sus 64 bits. */
function objeto(tipo: TipoDibujado, sitio: readonly number[]): readonly Solido[] {
  const izquierda = EMPIEZA[tipo];
  const pieza = NOMBRE[tipo];
  const primeraCasilla = tipo === 'particula' ? 0 : BYTES_DE_OBJETO;
  return [
    {
      id: `bandeja-${pieza}`,
      pieza,
      forma: 'caja',
      en: [izquierda + ANCHO_DE_OBJETO / 2, 0.3, 0],
      mide: [ANCHO_DE_OBJETO - 0.1, 0.15, 3.4],
      material: 'papel',
      tono: tipo === 'particula' ? -0.2 : -0.5,
    },
    ...sitio.map((byte, lugar): Solido => ({
      id: `byte-${String(primeraCasilla + lugar)}`,
      pieza: tipo === 'particula' ? piezaDelBit(tipo, lugar, 0) : 'v',
      forma: 'caja',
      en: [izquierda + (lugar + 0.5) * ANCHO_DE_CASILLA, 0.45, 0],
      mide: [ANCHO_DE_CASILLA * 0.95, 0.4, 2.8],
      material: 'papel',
      tono: papelDelBit(tipo, lugar, 0) === 'relleno' ? -0.6 : 0.2,
      impresos: [{ texto: enHexadecimal(byte), en: [0, FILA_DE_CIFRAS], cuerpo: 1, letra: 'codigo' }],
      aparte: [0, 1.1, 0],
      turno: 0.9,
    })),
    ...grupos(tipo).map((grupo, lugar): Solido => {
      const primero = grupo.bits[0] ?? { byte: 0, bit: 7 };
      return {
        id: `bits-${pieza}-${String(lugar)}`,
        pieza: grupo.pieza,
        forma: 'caja',
        en: [izquierda + xDelBit(primero.byte, primero.bit), 0.85, FILA_DE_BITS],
        mide: [ANCHO_DE_BIT * 0.7, 0.2, 0.7],
        material: 'papel',
        copias: {
          cuantas: [grupo.bits.length, 1, 1],
          paso: [ANCHO_DE_BIT, 0, 0],
          luces: Uint8Array.from(grupo.bits, ({ byte, bit }) => (((sitio[byte] ?? 0) >> bit) & 1) * 255),
        },
        aparte: [0, 2.2, 0],
        turno: 0.5,
      };
    }),
  ];
}

const LIBRES = Array.from({ length: CASILLAS - 2 * BYTES_DE_OBJETO }, (_, lugar): Solido => ({
  id: `byte-${String(2 * BYTES_DE_OBJETO + lugar)}`,
  pieza: 'libre',
  forma: 'caja',
  en: [EMPIEZA.double + ANCHO_DE_OBJETO + (lugar + 0.5) * ANCHO_DE_CASILLA, 0.3, 0],
  mide: [ANCHO_DE_CASILLA * 0.95, 0.15, 2.8],
  material: 'carton',
  tono: 0.3,
  impresos: [],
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

const ALTO_DEL_VALOR = 4;
const ANCHO_DEL_VALOR = 10;
const pieDelValor = (tipo: TipoDibujado): V3 => [EMPIEZA[tipo] + ANCHO_DE_OBJETO / 2, 4.5, -8.5];

/** La hoja de un tipo, a la altura que le toca, y la tarjeta con lo que se lee por sus ventanas. */
function lectura(tipo: TipoDibujado, sitio: readonly number[], bajada: number): readonly Solido[] {
  const izquierda = EMPIEZA[tipo];
  const centro = izquierda + ANCHO_DE_OBJETO / 2;
  const cuanto = Math.min(Math.max(bajada, 0), 1);
  const altura = ARRIBA + (ABAJO - ARRIBA) * cuanto;
  const fondo = DETRAS * (1 - cuanto);
  const ventanas = ventanasSobre(tipo);
  const pie = pieDelValor(tipo);
  return [
    {
      id: PLANTILLA[tipo],
      pieza: PLANTILLA[tipo],
      forma: 'hoja',
      en: [izquierda, altura, fondo],
      hoja: {
        contorno: rectangulo(0, ANCHO_DE_OBJETO, -1.8, 2.2),
        huecos: ventanas.map(({ desde, hasta }) =>
          rectangulo(desde, hasta, FILA_DE_BITS - 0.45, FILA_DE_BITS + 0.45),
        ),
        impresos: [
          ...ventanas
            .filter(({ desde, hasta, pieza }) => hasta - desde > 1.5 || pieza === 'signo')
            .map(({ desde, hasta, pieza }): Impreso => ({
              texto: ROTULOS[pieza] ?? pieza,
              en: [(desde + hasta) / 2, 0.2],
              cuerpo: 0.55,
              letra: 'codigo',
            })),
          {
            texto: tipo === 'particula' ? 'struct particula' : 'double',
            en: [ANCHO_DE_OBJETO / 2, 1.5],
            cuerpo: 0.9,
            letra: 'codigo',
          },
        ],
      },
      material: 'papel',
      tono: tipo === 'particula' ? 0.3 : 0.5,
      ...LO_DE_ARRIBA,
    },
    {
      id: VALOR[tipo],
      pieza: VALOR[tipo],
      forma: 'hoja',
      en: pie,
      giro: [INCLINACION, 0, 0],
      hoja: {
        contorno: rectangulo(-ANCHO_DEL_VALOR / 2, ANCHO_DEL_VALOR / 2, -ALTO_DEL_VALOR, 0),
        impresos: [{ texto: comoTexto(tipo, sitio), en: [0, -2], cuerpo: tipo === 'double' ? 2.2 : 1.3 }],
      },
      material: 'papel',
      ...LO_DE_ARRIBA,
    },
    {
      id: `hilo-${VALOR[tipo]}`,
      pieza: VALOR[tipo],
      forma: 'hilo',
      en: [centro, altura, fondo - 1.8],
      hasta: pie,
      radio: 0.06,
      arco: 0.5,
      material: 'papel',
      ...LO_DE_ARRIBA,
    },
  ];
}

/** Una etiqueta atada con un hilo a la bandeja de su objeto, cada una en su extremo. */
function nombre(tipo: TipoDibujado): readonly Solido[] {
  const x = tipo === 'particula' ? EMPIEZA.particula + 1.8 : EMPIEZA.double + ANCHO_DE_OBJETO - 1.8;
  const letra = NOMBRE[tipo];
  const pie: V3 = [x, 0, 6];
  return [
    {
      id: `nombre-${letra}`,
      pieza: `nombre-${letra}`,
      forma: 'hoja',
      en: pie,
      giro: [INCLINACION, 0, 0],
      hoja: {
        contorno: [
          [-1.3, 0],
          [-1.3, -1.9],
          [-0.7, -2.6],
          [0.7, -2.6],
          [1.3, -1.9],
          [1.3, 0],
        ],
        huecos: [rectangulo(-0.15, 0.15, -2.35, -2.05)],
        impresos: [{ texto: letra, en: [0, -0.95], cuerpo: 1.4, letra: 'codigo' }],
      },
      material: 'papel',
    },
    {
      id: `hilo-de-${letra}`,
      pieza: `nombre-${letra}`,
      forma: 'hilo',
      en: subiendo(pie, 2.2),
      hasta: [x, 0.45, 1.7],
      radio: 0.05,
      arco: 0.3,
      material: 'papel',
    },
  ];
}

const tarjeta = (id: 'memcmp' | 'igual', texto: string, en: V3): Solido => ({
  id,
  pieza: id,
  forma: 'hoja',
  en,
  giro: [INCLINACION, 0, 0],
  hoja: {
    contorno: rectangulo(-2.8, 2.8, -2.4, 0),
    impresos: [{ texto, en: [0, -1.2], cuerpo: 1.1, letra: 'codigo' }],
  },
  material: 'carton',
});

const hiloDe = (id: 'memcmp' | 'igual', numero: number, en: V3, hasta: V3): Solido => ({
  id: `hilo-${id}-${String(numero)}`,
  pieza: id,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.06,
  arco: 0.5,
  material: 'papel',
});

const PIE_DE_MEMCMP: V3 = [EMPIEZA.double, 0, 8];
const [X_DEL_VALOR, ...ALTURA_Y_FONDO_DEL_VALOR] = pieDelValor('double');
const PIE_DE_IGUAL: V3 = [X_DEL_VALOR + ANCHO_DEL_VALOR / 2 + 5, ...ALTURA_Y_FONDO_DEL_VALOR];

/** `memcmp` se ata a las dos bandejas, donde están los bytes. `==` se ata a la tarjeta del valor. */
const PREGUNTAS: readonly Solido[] = [
  tarjeta('memcmp', 'memcmp', PIE_DE_MEMCMP),
  hiloDe('memcmp', 0, subiendo(PIE_DE_MEMCMP, 2.4, -1), [EMPIEZA.double - 4, 0.45, 1.7]),
  hiloDe('memcmp', 1, subiendo(PIE_DE_MEMCMP, 2.4, 1), [EMPIEZA.double + 4, 0.45, 1.7]),
  { ...tarjeta('igual', '==', PIE_DE_IGUAL), ...LO_DE_ARRIBA },
  {
    ...hiloDe(
      'igual',
      0,
      subiendo(PIE_DE_IGUAL, 1.2, -2.8),
      subiendo(pieDelValor('double'), 2, ANCHO_DEL_VALOR / 2),
    ),
    ...LO_DE_ARRIBA,
  },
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

export function montaje(estado: Estado): Montaje {
  const { particula, double } = bytes(estado);
  return {
    metros: 0.01,
    pose: { mira: [-2.5, 6.5, 4], distancia: 66, grados: -16, altura: 38 },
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
