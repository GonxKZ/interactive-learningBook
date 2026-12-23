/**
 * El mapa de los errores, en relieve sobre la mesa.
 *
 * A lo ancho van las direcciones, media unidad por byte, y hacia quien mira avanza el tiempo. Un objeto es una losa
 * de papel, tan ancha como los bytes que se pidieron y tan larga como lo que dura. Cada acceso es una bandera
 * clavada donde cae, y los errores se ven porque su bandera no está sobre la losa que le toca. Al mover `ahora`, el
 * mapa se va haciendo: las losas crecen y las banderas aparecen cuando les llega el momento.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Hasta qué momento se ha dibujado, de 0 a `FIN`. */
  readonly ahora: number;
}

export const FIN = 24;
export const REPOSO: Estado = { ahora: FIN };

/** Hasta qué momento está hecho el mapa en cada paso: el del acceso o el borde del que habla, y nada posterior. */
const AHORA = {
  'por-el-sitio': [4, 5, 5, 6, 7.5],
  'por-el-tiempo': [10, 12.5, 16, 18, 20],
  'los-demas': [3.5, 8, 17, FIN],
} as const satisfies Readonly<Record<string, readonly number[]>>;

export const estadoDelPaso = ((recorrido, paso) => ({
  ahora: suPaso<number>(AHORA[suRecorrido(AHORA, recorrido)], paso),
})) satisfies EstadoDelPaso<Estado>;

/** Media unidad por byte, con el primero del objeto en −6. */
export const POR_BYTE = 0.5;
const PRIMERO = -6;
const enX = (byte: number): number => PRIMERO + byte * POR_BYTE;
const enZ = (momento: number): number => momento - FIN / 2;

interface Losa {
  readonly pieza: string;
  readonly desde: number;
  readonly bytes: number;
  readonly nace: number;
  /** `null` si nadie la cierra nunca. */
  readonly muere: number | null;
  readonly material: Material;
  readonly tono: number;
  readonly alto: number;
  readonly rotulo: string;
  /** Cuánto antes de que acabe la losa va su rótulo, para que no lo tape lo que se alza en ese borde. */
  readonly antes?: number;
  /** Cuánto se corre hacia un lado, para que no lo tape la bandera que tiene al lado. */
  readonly lado?: number;
}

/**
 * Bytes contados desde el principio del objeto. Los de `malloc(24)` en glibc son 24 útiles y 8 de cabecera.
 * Nacen por orden de dirección, que es como glibc corta los bloques nuevos.
 */
export const LOSAS: readonly Losa[] = [
  {
    pieza: 'objeto',
    desde: 0,
    bytes: 24,
    nace: 1,
    muere: 10,
    material: 'papel',
    tono: 0.2,
    alto: 0.8,
    rotulo: 'objeto',
    antes: 1.3,
    lado: 0.95,
  },
  {
    pieza: 'cabecera',
    desde: 24,
    bytes: 8,
    nace: 2,
    muere: null,
    material: 'carton',
    tono: -0.2,
    alto: 0.5,
    rotulo: '8',
    lado: -1.2,
  },
  {
    pieza: 'vecino',
    desde: 32,
    bytes: 24,
    nace: 2,
    muere: null,
    material: 'papel',
    tono: -0.1,
    alto: 0.8,
    rotulo: 'vecino',
    lado: -3.6,
  },
  {
    pieza: 'libre',
    desde: 0,
    bytes: 24,
    nace: 10,
    muere: 15,
    material: 'carton',
    tono: 0.2,
    alto: 0.12,
    rotulo: 'libre',
    antes: 2,
  },
  {
    pieza: 'otro-dueno',
    desde: 0,
    bytes: 24,
    nace: 15,
    muere: 20,
    material: 'papel',
    tono: -0.3,
    alto: 0.8,
    rotulo: 'otro dueño',
    antes: 3.4,
    lado: 2.9,
  },
  {
    pieza: 'libre',
    desde: 0,
    bytes: 24,
    nace: 20,
    muere: null,
    material: 'carton',
    tono: 0.2,
    alto: 0.12,
    rotulo: 'libre',
    antes: 2,
  },
  {
    pieza: 'perdido',
    desde: -32,
    bytes: 24,
    nace: 0,
    muere: null,
    material: 'papel',
    tono: 0.1,
    alto: 0.8,
    rotulo: 'perdido',
  },
];

interface Bandera {
  readonly pieza: string;
  readonly byte: number;
  readonly momento: number;
  readonly rotulo: string;
  /** Un acceso malo lleva la bandera de cobre. */
  readonly mal: boolean;
}

export const BANDERAS: readonly Bandera[] = [
  { pieza: 'bueno', byte: 5, momento: 5, rotulo: 'bien', mal: false },
  { pieza: 'tipo-equivocado', byte: 16, momento: 8, rotulo: 'otro tipo', mal: true },
  { pieza: 'escritura-fuera', byte: 27, momento: 5, rotulo: 'escribe', mal: true },
  { pieza: 'lectura-fuera', byte: 42, momento: 7.5, rotulo: 'lee', mal: true },
  { pieza: 'uso-pronto', byte: 20, momento: 12.5, rotulo: 'usa', mal: true },
  { pieza: 'uso-tarde', byte: 6, momento: 18, rotulo: 'usa', mal: true },
];

const ALTO_DEL_ASTA = 3.4;
const entre = (minimo: number, valor: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));

function losa(
  { pieza, desde, bytes, nace, muere, material, tono, alto, rotulo, antes = 1, lado = 0 }: Losa,
  ahora: number,
): readonly Solido[] {
  const largo = entre(0, ahora, muere ?? FIN) - nace;
  if (largo <= 0) return [];
  const ancho = bytes * POR_BYTE;
  return [
    {
      id: `losa-${pieza}-${String(nace)}`,
      pieza,
      forma: 'caja',
      en: [enX(desde) + ancho / 2, 0, enZ(nace + largo / 2)],
      mide: [ancho - 0.1, alto, largo],
      material,
      tono,
      // Recién nacida, la losa es tan corta que el rótulo se saldría por detrás.
      impresos: [{ texto: rotulo, en: [lado, Math.max(0.5 - largo / 2, largo / 2 - antes)], cuerpo: 0.9 }],
      aparte: [0, pieza === 'otro-dueno' ? 6 : pieza === 'objeto' ? 3 : 0, 0],
      turno: 0.5,
    },
  ];
}

function bandera({ pieza, byte, momento, rotulo, mal }: Bandera, ahora: number): readonly Solido[] {
  if (momento > ahora) return [];
  const x = enX(byte + 0.5);
  const z = enZ(momento);
  const comun = { pieza, aparte: [0, 7, 0], turno: 0 } as const;
  return [
    {
      ...comun,
      id: `asta-${pieza}`,
      forma: 'cilindro',
      en: [x, 0.85, z],
      mide: [0.18, ALTO_DEL_ASTA, 0.18],
      material: mal ? 'cobre' : 'papel',
    },
    {
      ...comun,
      id: `bandera-${pieza}`,
      forma: 'caja',
      en: [x + 1.5, ALTO_DEL_ASTA - 0.5, z],
      mide: [2.8, 1.3, 0.12],
      material: 'dato',
      luz: mal ? 1 : 0.35,
    },
    {
      ...comun,
      id: `rotulo-${pieza}`,
      forma: 'caja',
      en: [x + 1.5, 0.82, z + 0.9],
      mide: [3, 0.06, 1],
      material: 'papel',
      impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 0.65 }],
    },
  ];
}

interface Borde {
  readonly pieza: string;
  readonly momento: number;
  readonly rotulo: string;
}

export const BORDES: readonly Borde[] = [
  { pieza: 'nacimiento', momento: 1, rotulo: 'malloc' },
  { pieza: 'final', momento: 10, rotulo: 'free' },
  { pieza: 'segundo-final', momento: 20, rotulo: 'free otra vez' },
];

function borde({ pieza, momento, rotulo }: Borde, ahora: number): readonly Solido[] {
  if (momento > ahora) return [];
  return [
    {
      id: `borde-${pieza}`,
      pieza,
      forma: 'caja',
      en: [0, 0.85, enZ(momento)],
      mide: [12.6, 0.5, 0.5],
      material: pieza === 'segundo-final' ? 'cobre' : 'carton',
      impresos: [{ texto: rotulo, en: [-4.4, 0], cuerpo: 0.42 }],
      aparte: [0, pieza === 'segundo-final' ? 9 : 4.5, 0],
      turno: 0.25,
    },
  ];
}

function sinEscribir(ahora: number): readonly Solido[] {
  const largo = entre(0, ahora, 3.5) - 1.4;
  if (largo <= 0) return [];
  return [
    {
      id: 'franja-sin-escribir',
      pieza: 'sin-escribir',
      forma: 'caja',
      en: [0, 0.82, enZ(1.4 + largo / 2)],
      mide: [11.6, 0.35, largo],
      material: 'vidrio',
      aparte: [0, 6, 0],
      turno: 0.25,
    },
  ];
}

/** Dos direcciones iguales, unidas por un arco que no toca la memoria. */
function mismaDireccion(ahora: number): readonly Solido[] {
  if (ahora < 17) return [];
  const comun = { pieza: 'misma-direccion', aparte: [-4, 4, 0], turno: 0 } as const;
  return [
    {
      ...comun,
      id: 'arco-de-la-misma-direccion',
      forma: 'hilo',
      en: [enX(0) + 0.3, 0.9, enZ(3.9)],
      hasta: [enX(0) + 0.3, 0.9, enZ(17)],
      radio: 0.08,
      arco: 5,
      material: 'cobre',
    },
    {
      ...comun,
      id: 'igual',
      forma: 'caja',
      en: [enX(0) - 1.4, 5.2, enZ(10.4)],
      mide: [2.4, 0.16, 2.4],
      material: 'papel',
      impresos: [{ texto: '=', en: [0, 0], cuerpo: 2 }],
    },
  ];
}

const REGLAS: readonly Solido[] = [
  {
    id: 'regla-de-direcciones',
    pieza: 'direcciones',
    forma: 'caja',
    en: [enX(8), -0.3, enZ(-2.2)],
    mide: [50, 0.3, 1.6],
    material: 'papel',
    impresos: [{ texto: 'direcciones', en: [-20, 0], cuerpo: 0.9 }],
  },
  {
    id: 'marcas-cada-ocho-bytes',
    pieza: 'direcciones',
    forma: 'caja',
    en: [enX(-40), 0, enZ(-1.7)],
    mide: [0.08, 0.12, 0.6],
    material: 'carton',
    tono: -0.5,
    copias: { cuantas: [13, 1, 1], paso: [8 * POR_BYTE, 0, 0] },
  },
  {
    id: 'regla-del-tiempo',
    pieza: 'tiempo',
    forma: 'caja',
    en: [enX(60), -0.3, 0],
    mide: [1.6, 0.3, FIN + 2],
    material: 'papel',
    impresos: [{ texto: 'tiempo', en: [0, FIN / 2 - 1], cuerpo: 0.6 }],
  },
];

function marcaDeAhora(ahora: number): Solido {
  return {
    id: 'ahora',
    pieza: 'tiempo',
    forma: 'caja',
    en: [enX(60), 0.02, enZ(ahora)],
    mide: [1.8, 0.3, 0.2],
    material: 'dato',
    luz: 1,
  };
}

export const montaje = ({ ahora }: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [2, 0, 0], distancia: 62, grados: -14, altura: 46 },
  solidos: [
    ...REGLAS,
    marcaDeAhora(ahora),
    ...LOSAS.flatMap((una) => losa(una, ahora)),
    ...sinEscribir(ahora),
    ...BORDES.flatMap((uno) => borde(uno, ahora)),
    ...BANDERAS.flatMap((una) => bandera(una, ahora)),
    ...mismaDireccion(ahora),
  ],
});
