/**
 * x² − 1 por dos caminos, cifra a cifra.
 *
 * Hay un taco por cifra binaria, alto si es un 1 y bajo si es un 0, y en todas las filas la misma columna pesa lo
 * mismo. No llevan la cifra escrita, porque con 47 en fila no se leería en un teléfono. La dicen dos de muestra, a la
 * izquierda. Al fondo está el producto entero. Delante, a un lado de cada paso, lo que guarda una instrucción de multiplicar y lo que deja la resta. La
 * última fila es la de la FMA. Los bits salen de `src/domain/numeros` con x = 1,0008, el ejemplo del capítulo.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { binary32, redondear, valorDeOrden } from '#dominio/numeros/formato.ts';
import {
  deTexto,
  escribir,
  multiplicar,
  potenciaDeDos,
  racional,
  restar,
} from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';

export interface Estado {
  /** Si ya se ha multiplicado. */
  readonly producto: boolean;
  /** Con dos instrucciones: 0, nada; 1, el producto redondeado; 2, además la resta. */
  readonly dos: 0 | 1 | 2;
  /** Con una FMA: 0, nada; 1, le llega el producto; 2, la resta con todas las cifras; 3, además el redondeo. */
  readonly una: 0 | 1 | 2 | 3;
  /** Lo que se resta: el 1 del ejemplo, o el mismo producto ya redondeado. */
  readonly resta: 'uno' | 'el-mismo';
}
const estado = (dos: Estado['dos'], una: Estado['una'], resta: Estado['resta'] = 'uno'): Estado => ({
  producto: true,
  dos,
  una,
  resta,
});

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'con-y-sin-fma': [
    { ...estado(0, 0), producto: false },
    estado(0, 0),
    estado(1, 0),
    estado(2, 0),
    estado(2, 1),
    estado(2, 2),
    estado(2, 3),
  ],
  'un-numero-menos-el-mismo': [
    estado(0, 0, 'el-mismo'),
    estado(1, 0, 'el-mismo'),
    estado(1, 1, 'el-mismo'),
    estado(2, 3, 'el-mismo'),
  ],
};
export const REPOSO = estado(2, 3);

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)] ?? [], paso)) satisfies EstadoDelPaso<Estado>;

/** El `float` más cercano a un número positivo. */
function enFloat(valor: Racional): Racional {
  const cercano = valorDeOrden(binary32, redondear(binary32, valor, 'al-par').orden);
  if (cercano === null) throw new Error('El resultado no cabe en un `float`');
  return cercano;
}

const UNO = racional(1n);
export const X = enFloat(deTexto('1,0008') ?? UNO);
export const PRODUCTO = multiplicar(X, X);
export const REDONDEADO = enFloat(PRODUCTO);
const loQueResta = ({ resta }: Estado): Racional => (resta === 'uno' ? UNO : REDONDEADO);
/** Lo que deja cada camino. */
export const conDos = (uno: Estado): Racional => enFloat(restar(REDONDEADO, loQueResta(uno)));
export const conUna = (uno: Estado): Racional => {
  const entero = restar(PRODUCTO, loQueResta(uno));
  return uno.una === 3 ? enFloat(entero) : entero;
};

/** Cuántas cifras tiene el producto detrás de la coma. */
export const DECIMALES = 46;
const COLUMNAS = DECIMALES + 1;
/** Las cifras de un número menor que 2, empezando por la de las unidades. */
export function cifrasDe(valor: Racional): readonly (0 | 1)[] {
  const { n, d } = multiplicar(valor, potenciaDeDos(DECIMALES));
  if (d !== 1n || n < 0n || n >= 1n << BigInt(COLUMNAS))
    throw new Error('No cabe en las columnas del dibujo');
  return Array.from(n.toString(2).padStart(COLUMNAS, '0'), (cifra) => (cifra === '1' ? 1 : 0));
}

/** Las cifras que guarda un `float`. */
export const CABEN = binary32.fraccion + 1;
/** La primera cifra que no es un cero, o la de las unidades si no hay ninguna. */
const primeraDe = (valor: Racional): number => Math.max(0, cifrasDe(valor).indexOf(1));

/* ---- Medidas, en centímetros de papel ---- */

const TACO = { ancho: 0.58, fondo: 1.1, uno: 0.7, cero: 0.24, nada: 0.05 } as const;
const PASO = 0.68;
const PEANA = 0.22;
const Z = { producto: -12.6, redondeado: -5.8, dos: 0.6, fma: 9.4 } as const;
export const xDe = (columna: number): number => (columna - (COLUMNAS - 1) / 2) * PASO;
/** El rótulo va delante de su fila, y a la derecha deja sitio a los hilos. */
const ROTULO = { ancho: 19, fondo: 3.6, x: xDe(0) + 9.6, delante: 3, cuerpo: 1.42 } as const;

type Fila = keyof typeof Z;
interface ComoVa {
  readonly fila: Fila;
  readonly pieza: string;
  readonly valor: Racional;
  /** Hasta que le toca, la fila está vacía. */
  readonly puesta: boolean;
  /** La última columna que se enseña. Detrás solo habría ceros de relleno. */
  readonly hasta: number;
  readonly material: 'carton' | 'cobre' | 'laca' | 'oro';
  readonly rotulo: string;
  readonly turno: number;
  /** Desde esta columna los tacos son de otra pieza. */
  readonly aparte?: { readonly desde: number; readonly pieza: string };
}

function fila({
  fila: cual,
  pieza,
  valor,
  puesta,
  hasta,
  material,
  rotulo,
  turno,
  aparte,
}: ComoVa): readonly Solido[] {
  const sube = SUBE[cual];
  const cifras = cifrasDe(valor);
  const primera = primeraDe(valor);
  const escrito = escribir(valor, 11);
  return [
    {
      id: `peana-${cual}`,
      pieza,
      forma: 'caja',
      en: [0, 0, Z[cual]],
      mide: [COLUMNAS * PASO + 0.5, PEANA, 1.8],
      material,
      aparte: [0, sube, 0],
      turno,
    },
    ...cifras.map((cifra, columna): Solido => {
      const esta = puesta && columna >= primera && columna <= hasta;
      return {
        id: `${cual}-${String(columna)}`,
        pieza: aparte !== undefined && columna >= aparte.desde ? aparte.pieza : pieza,
        forma: 'caja',
        en: [xDe(columna), PEANA, Z[cual]],
        mide: [TACO.ancho, esta ? (cifra === 1 ? TACO.uno : TACO.cero) : TACO.nada, TACO.fondo],
        material: 'papel',
        tono: esta ? 0 : -0.6,
        luz: esta ? cifra : 0,
        aparte: [0, sube + 0.6 + (aparte !== undefined && columna >= aparte.desde ? 1.2 : 0), 0],
        turno: turno + 0.001 * columna,
      };
    }),
    {
      id: `rotulo-${cual}`,
      pieza,
      forma: 'caja',
      en: [ROTULO.x, 0, Z[cual] + ROTULO.delante],
      mide: [ROTULO.ancho, 0.2, ROTULO.fondo],
      material: 'papel',
      luz: puesta ? 0.3 : 0,
      aparte: [0, sube, 0],
      turno,
      impresos: [rotulo, ...(puesta ? [escrito] : [])].map((texto, renglon) => ({
        texto,
        en: [0, renglon === 0 ? -0.85 : 0.85],
        cuerpo: ROTULO.cuerpo,
        letra: 'codigo',
      })),
    },
  ];
}

interface Hilo {
  readonly id: string;
  readonly pieza: string;
  readonly en: V3;
  readonly hasta: V3;
  /** Hasta que le toca, se queda recogido en su principio. */
  readonly tendido: boolean;
  /** Al despiezar sube lo que suben, de media, las dos cosas que une. */
  readonly sube: number;
  readonly arco?: number;
}
const hilo = ({ id, pieza, en, hasta, tendido, sube, arco = 1 }: Hilo): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta: tendido ? hasta : [en[0], en[1] + 0.01, en[2]],
  radio: tendido ? 0.07 : 0.001,
  arco: tendido ? arco : 0,
  material: 'cobre',
  luz: tendido ? 1 : 0,
  aparte: [0, sube, 0],
});

/** Lo que sube cada fila al despiezar, una por encima de otra. */
const SUBE = { producto: 0.6, redondeado: 1.2, dos: 1.8, fma: 2.4 } as const;
const SUBE_LA_FICHA = 1.6;

const X_IZQUIERDA = xDe(0) - 3.6;

/** Un taco alto y uno bajo con su cifra. No son de ninguna pieza, porque valen para las cuatro filas. */
const muestras: readonly Solido[] = ([1, 0] as const).map((cifra, i) => ({
  id: `muestra-de-un-${String(cifra)}`,
  forma: 'caja',
  en: [X_IZQUIERDA + (i === 0 ? -1.3 : 1.3), 0, Z.redondeado],
  mide: [2.2, cifra === 1 ? TACO.uno : TACO.cero, 2.2],
  material: 'papel',
  luz: cifra,
  aparte: [-0.8, SUBE.redondeado, 0],
  turno: 0.3,
  impresos: [{ texto: String(cifra), en: [0, 0], cuerpo: 1.9, letra: 'codigo' }],
}));

/** La ficha de x, a la izquierda del producto, y la del número que se resta, entre los dos caminos. */
const fichas = (uno: Estado): readonly Solido[] => [
  {
    id: 'ficha-x',
    pieza: 'x',
    forma: 'caja',
    en: [X_IZQUIERDA, 0, Z.producto],
    mide: [4.8, 0.5, 2.6],
    material: 'oro',
    aparte: [-0.8, SUBE_LA_FICHA, 0],
    turno: 0,
    impresos: [
      { texto: 'x', en: [0, -0.6], cuerpo: 0.9, letra: 'codigo' },
      { texto: '1,0008', en: [0, 0.55], cuerpo: 0.8, letra: 'codigo' },
    ],
  },
  {
    id: 'ficha-de-lo-que-se-resta',
    pieza: 'uno',
    forma: 'caja',
    en: [X_IZQUIERDA, 0, (Z.dos + Z.fma) / 2],
    mide: [4.8, 0.5, 2.6],
    material: 'laca',
    luz: uno.dos === 2 || uno.una > 1 ? 0.6 : 0,
    aparte: [-0.8, SUBE_LA_FICHA, 0],
    turno: 0.5,
    impresos: [
      {
        texto: uno.resta === 'uno' ? '− 1' : '− x²',
        en: [0, uno.resta === 'uno' ? 0 : -0.5],
        cuerpo: 0.95,
        tinta: 'claro',
        letra: 'codigo',
      },
      ...(uno.resta === 'uno'
        ? []
        : [{ texto: 'redondeado', en: [0, 0.6] as const, cuerpo: 0.6, tinta: 'claro' as const }]),
    ],
  },
  hilo({
    id: 'hilo-de-x',
    pieza: 'x',
    en: [X_IZQUIERDA + 2.4, 0.4, Z.producto],
    hasta: [xDe(0) - 0.6, PEANA, Z.producto],
    tendido: uno.producto,
    sube: (SUBE_LA_FICHA + SUBE.producto) / 2,
  }),
  hilo({
    id: 'hilo-de-la-resta-a-dos',
    pieza: 'uno',
    en: [X_IZQUIERDA + 1.6, 0.5, (Z.dos + Z.fma) / 2 - 1],
    hasta: [xDe(0) - 0.6, PEANA, Z.dos],
    tendido: uno.dos === 2,
    sube: (SUBE_LA_FICHA + SUBE.dos) / 2,
  }),
  hilo({
    id: 'hilo-de-la-resta-a-una',
    pieza: 'uno',
    en: [X_IZQUIERDA + 1.6, 0.5, (Z.dos + Z.fma) / 2 + 1],
    hasta: [xDe(0) - 0.6, PEANA, Z.fma],
    tendido: uno.una > 1,
    sube: (SUBE_LA_FICHA + SUBE.fma) / 2,
  }),
];

/** Por dónde baja cada camino, sobre los huecos de la derecha, que se quedan vacíos. */
const caminos = (uno: Estado): readonly Solido[] => {
  const delante = (cual: Fila): V3 => [xDe(COLUMNAS - 7), PEANA, Z[cual] + 0.9];
  const detras = (cual: Fila): V3 => [xDe(COLUMNAS - 7), PEANA, Z[cual] - 0.9];
  return [
    hilo({
      id: 'hilo-al-redondeado',
      pieza: 'redondeado',
      en: delante('producto'),
      hasta: detras('redondeado'),
      tendido: uno.dos > 0,
      sube: (SUBE.producto + SUBE.redondeado) / 2,
    }),
    hilo({
      id: 'hilo-a-los-dos-redondeos',
      pieza: 'dos-redondeos',
      en: delante('redondeado'),
      hasta: detras('dos'),
      tendido: uno.dos === 2,
      sube: (SUBE.redondeado + SUBE.dos) / 2,
    }),
    hilo({
      id: 'hilo-a-la-fma',
      pieza: 'fma',
      en: [xDe(COLUMNAS - 2), PEANA, Z.producto + 0.9],
      hasta: [xDe(COLUMNAS - 2), PEANA, Z.fma - 0.9],
      tendido: uno.una > 0,
      sube: (SUBE.producto + SUBE.fma) / 2,
      arco: 3.4,
    }),
  ];
};

/** Lo que pone en la última fila. Antes de redondear todavía no es lo que devuelve `fmaf`. */
function rotuloDeLaFma({ una, resta }: Estado): string {
  if (resta === 'el-mismo') return 'fmaf(x, x, −x²)';
  return una === 2 ? 'x · x − 1' : 'fmaf(x, x, −1)';
}

export function montaje(uno: Estado = REPOSO): Montaje {
  const mismo = uno.resta === 'el-mismo';
  return {
    metros: 0.01,
    pose: { mira: [-2.7, 0, 0.4], distancia: 80, grados: -6, altura: 54 },
    solidos: [
      ...muestras,
      ...fichas(uno),
      ...fila({
        fila: 'producto',
        pieza: 'producto',
        valor: PRODUCTO,
        puesta: uno.producto,
        hasta: DECIMALES,
        material: 'carton',
        rotulo: 'x · x',
        turno: 0.1,
        aparte: { desde: CABEN, pieza: 'sobrantes' },
      }),
      ...fila({
        fila: 'redondeado',
        pieza: 'redondeado',
        valor: REDONDEADO,
        puesta: uno.dos > 0,
        hasta: CABEN - 1,
        material: 'cobre',
        rotulo: 'float(x · x)',
        turno: 0.3,
      }),
      ...fila({
        fila: 'dos',
        pieza: 'dos-redondeos',
        valor: conDos(uno),
        puesta: uno.dos === 2,
        // Si se resta lo mismo, solo queda un 0.
        hasta: mismo ? 0 : CABEN - 1,
        material: 'cobre',
        rotulo: mismo ? 'float(x²) − float(x²)' : 'float(x · x) − 1',
        turno: 0.6,
      }),
      ...fila({
        fila: 'fma',
        pieza: 'fma',
        valor: conUna(uno),
        puesta: uno.una > 1,
        hasta: uno.una === 3 ? primeraDe(conUna(uno)) + CABEN - 1 : DECIMALES,
        material: 'oro',
        rotulo: rotuloDeLaFma(uno),
        turno: 0.8,
      }),
      ...caminos(uno),
    ],
  };
}
