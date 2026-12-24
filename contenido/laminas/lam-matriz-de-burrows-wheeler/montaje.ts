/**
 * Las siete vueltas de «patata$» en fichas de papel, una fila por vuelta, sobre la mesa.
 *
 * La primera columna y la última son gruesas, y las de en medio, de cartón fino, porque se dibujan y no se guardan. En
 * las dos gruesas cada letra lleva detrás el número que le toca entre las iguales, contando desde arriba. De cada ficha
 * de L sale un hilo a la misma letra en F. Los de las aes no se cruzan entre ellos, y los de las tes tampoco: es lo que
 * dice el capítulo del orden. Un peón marca la fila en la que se está, y una abrazadera de oro, las filas que quedan
 * al buscar. Delante va saliendo el texto, o el patrón según se lee.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'volver' | 'buscar-ata';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'volver', paso: null };

const TEXTO = 'patata$';
const N = TEXTO.length;

/** Las vueltas, en orden. El $ va antes que las letras también en ASCII. */
export const VUELTAS: readonly string[] = Array.from(
  TEXTO,
  (_, i) => TEXTO.slice(i) + TEXTO.slice(0, i),
).sort((una, otra) => (una < otra ? -1 : 1));
const primeraDe = (fila: number): string => VUELTAS[fila]?.[0] ?? '';
const ultimaDe = (fila: number): string => VUELTAS[fila]?.[N - 1] ?? '';

const FILAS: readonly number[] = VUELTAS.map((_, fila) => fila);

/** Cuántas letras iguales hay por encima en su columna, contando la propia. */
const cualEs = (columna: (fila: number) => string, fila: number): number =>
  FILAS.filter((otra) => otra <= fila && columna(otra) === columna(fila)).length;

/** La fila de F en la que está la letra que hay en L en esta fila. */
export const saltoDe = (fila: number): number =>
  FILAS.findIndex(
    (otra) => primeraDe(otra) === ultimaDe(fila) && cualEs(primeraDe, otra) === cualEs(ultimaDe, fila),
  );

/** Lo que cambia de un paso a otro. */
interface Momento {
  /** La fila en la que está el peón. */
  readonly fila: number;
  /** La primera y la última de las filas que quedan. `null` si no se está buscando. */
  readonly quedan: readonly [number, number] | null;
  /** Las fichas de L que se están leyendo, por su fila. */
  readonly leidas: readonly number[];
  /** Los saltos que se acaban de dar, por la fila de la que salen. */
  readonly saltos: readonly number[];
  /** Lo que se lleva escrito o leído, delante. */
  readonly tira: string;
}

const QUIETO: Momento = { fila: 0, quedan: null, leidas: [], saltos: [], tira: '' };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const PASOS: Readonly<Record<Estado['recorrido'], readonly Momento[]>> = {
  volver: [
    QUIETO,
    { ...QUIETO, leidas: [0], tira: 'a' },
    { ...QUIETO, fila: 1, saltos: [0], tira: 'a' },
    { ...QUIETO, fila: 1, leidas: [1], tira: 'ta' },
    { ...QUIETO, fila: 5, saltos: [1], tira: 'ta' },
    { ...QUIETO, fila: 3, saltos: [5, 2, 6], tira: 'atata' },
    { ...QUIETO, fila: 4, leidas: [3], saltos: [3], tira: 'patata' },
    { ...QUIETO, fila: 4, leidas: [4], tira: 'patata' },
  ],
  'buscar-ata': [
    { ...QUIETO, quedan: [1, 3], tira: 'a' },
    { ...QUIETO, quedan: [1, 3], leidas: [1, 2], tira: 'a' },
    { ...QUIETO, quedan: [5, 6], saltos: [1, 2], tira: 'ta' },
    { ...QUIETO, quedan: [5, 6], leidas: [5, 6], tira: 'ta' },
    { ...QUIETO, quedan: [2, 3], saltos: [5, 6], tira: 'ata' },
  ],
};

export const estadoDelPaso = ((recorrido, paso) => {
  const suyo = suRecorrido(PASOS, recorrido);
  return { recorrido: suyo, paso: suNumero(PASOS[suyo], paso) };
}) satisfies EstadoDelPaso<Estado>;

const ANCHO = 3;
const FONDO = 2.55;
const ENTRE_FILAS = 2.85;
/** Lo que se separan F y L de las de en medio. */
const HUECO = 1.5;
const GRUESO = 0.9;

const xDe = (columna: number): number =>
  (columna - (N - 1) / 2) * (ANCHO + 0.12) + (columna === 0 ? -HUECO : columna === N - 1 ? HUECO : 0);
const zDe = (fila: number): number => (fila - (N - 1) / 2) * ENTRE_FILAS - 1.4;

const NOMBRES: Readonly<Record<string, string>> = { a: 'aes', t: 'tes' };

const PIEZA_DE_F: Readonly<Record<string, string>> = {
  a: 'primera/aes',
  t: 'primera/tes',
  p: 'primera/pe',
  $: 'matriz/dolar',
};
const PIEZA_DE_L: Readonly<Record<string, string>> = { a: 'ultima/aes', t: 'ultima/tes', $: 'ultima/dolar' };

const letra = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso => ({
  texto,
  en,
  cuerpo,
  letra: 'codigo',
});

/** Una letra con el número que le toca entre las iguales. Si es la única, sin número. */
const conSuNumero = (cual: string, numero: number): readonly Impreso[] =>
  cual in NOMBRES
    ? [letra(cual, 1.9, [-0.45, 0]), letra(String(numero), 1.05, [0.75, 0.45])]
    : [letra(cual, 1.9)];

function ficha(fila: number, columna: number, { leidas, quedan }: Momento): Solido {
  const extremo = columna === 0 || columna === N - 1;
  const cual = VUELTAS[fila]?.[columna] ?? '';
  const comun = { id: `ficha-${String(fila)}-${String(columna)}`, forma: 'caja' } as const;
  const en: V3 = [xDe(columna), 0, zDe(fila)];
  if (!extremo)
    return {
      ...comun,
      pieza: fila === 0 ? 'matriz/dolar' : 'matriz/medio',
      en,
      mide: [ANCHO, 0.18, FONDO],
      material: 'carton',
      tono: (fila + columna) % 2 === 0 ? 0.1 : -0.1,
      aparte: [0, 0.8, 0],
      turno: 0.3 + columna * 0.05,
      impresos: [letra(cual, 1.55)],
    };
  const deF = columna === 0;
  const dentro = quedan !== null && fila >= quedan[0] && fila <= quedan[1];
  const luz = (deF ? dentro : leidas.includes(fila)) ? 0.6 : 0;
  return {
    ...comun,
    pieza: (deF ? PIEZA_DE_F : PIEZA_DE_L)[cual] ?? (deF ? 'primera' : 'ultima'),
    en,
    mide: [ANCHO, GRUESO, FONDO],
    material: 'papel',
    tono: cual === 'a' ? 0.35 : cual === 't' ? -0.35 : 0,
    ...(luz > 0 ? { luz } : {}),
    aparte: [deF ? -1.6 : 1.6, 0, 0],
    turno: 0.75,
    impresos: conSuNumero(cual, cualEs(deF ? primeraDe : ultimaDe, fila)),
  };
}

const MATERIAL_DEL_HILO: Readonly<Record<string, Material>> = { a: 'cobre', t: 'oro' };

/** De cada letra de L a la misma en F. Los de una misma letra van a la misma altura, y no se cruzan. */
const hilos = ({ saltos }: Momento): readonly Solido[] =>
  FILAS.map((fila): Solido => {
    const cual = ultimaDe(fila);
    const dado = saltos.includes(fila);
    return {
      id: `hilo-${String(fila)}`,
      pieza: 'salto',
      forma: 'hilo',
      en: [xDe(N - 1) - ANCHO / 2 + 0.2, GRUESO + 0.05, zDe(fila)],
      hasta: [xDe(0) + ANCHO / 2 - 0.2, GRUESO + 0.05, zDe(saltoDe(fila))],
      radio: dado ? 0.16 : 0.06,
      arco: cual === 'a' ? 2.4 : cual === 't' ? 3.6 : 1.4,
      material: MATERIAL_DEL_HILO[cual] ?? 'estaño',
      ...(dado ? { luz: 1 } : {}),
      // Más arriba que las de en medio, para que se vean enteros.
      aparte: [0, 4.5, 0],
      turno: 0.1,
    };
  });

/** El peón está a la derecha de L, en la fila que se está leyendo. Al buscar no hace falta, y espera arriba. */
function peon({ fila, quedan }: Momento): readonly Solido[] {
  const x = xDe(N - 1) + ANCHO / 2 + 1.5;
  const z = quedan === null ? zDe(fila) : zDe(0);
  return (
    [
      { id: 'peon-base', forma: 'cilindro', mide: [1.6, 0.35, 1.6], sube: 0 },
      { id: 'peon-cuerpo', forma: 'cilindro', mide: [0.9, 1.2, 0.9], sube: 0.35 },
      { id: 'peon-cabeza', forma: 'esfera', mide: [1.2, 1.2, 1.2], sube: 1.35 },
    ] as const
  ).map(({ id, forma, mide, sube }) => ({
    id,
    pieza: 'salto',
    forma,
    en: [x, sube, z],
    mide,
    material: 'laca',
    aparte: [1.6, 0, 0],
    turno: 0.75,
  }));
}

/** La abrazadera que coge las filas que quedan. Al volver no se usa, y está apartada con las de las aes. */
function abrazadera({ quedan }: Momento): readonly Solido[] {
  const [desde, hasta] = quedan ?? [1, 3];
  const x = xDe(0) - ANCHO / 2 - (quedan === null ? 3.2 : 0.7);
  const arriba = zDe(desde) - FONDO / 2 - 0.1;
  const abajo = zDe(hasta) + FONDO / 2 + 0.1;
  const comun = {
    pieza: 'intervalo',
    forma: 'caja',
    material: 'oro',
    aparte: [-3, 0, 0],
    turno: 0.9,
  } as const;
  return [
    {
      ...comun,
      id: 'abrazadera-lomo',
      en: [x, 0, (arriba + abajo) / 2],
      mide: [0.5, 1.1, abajo - arriba + 0.4],
    },
    { ...comun, id: 'abrazadera-arriba', en: [x + 0.8, 0, arriba], mide: [1.6, 1.1, 0.4] },
    { ...comun, id: 'abrazadera-abajo', en: [x + 0.8, 0, abajo], mide: [1.6, 1.1, 0.4] },
  ];
}

const DELANTE = zDe(N - 1) + 5.1;
const HUECOS_DE_LA_TIRA = N - 1;

/** Delante, lo que se lleva escrito. Entra por la derecha, porque se sabe de atrás adelante. */
const tira = ({ tira: escrito }: Momento): readonly Solido[] =>
  Array.from({ length: HUECOS_DE_LA_TIRA }, (_, lugar): Solido => {
    const suya = escrito[lugar - (HUECOS_DE_LA_TIRA - escrito.length)];
    return {
      id: `tira-${String(lugar)}`,
      pieza: 'matriz',
      forma: 'caja',
      en: [(lugar - (HUECOS_DE_LA_TIRA - 1) / 2) * (ANCHO + 0.12), 0, DELANTE],
      mide: [ANCHO, suya === undefined ? 0.1 : 0.45, 3],
      material: suya === undefined ? 'carton' : 'papel',
      tono: suya === undefined ? -0.3 : 0.4,
      aparte: [0, 0, 1.6],
      turno: 0.9,
      ...(suya === undefined ? {} : { impresos: [letra(suya, 2)] }),
    };
  });

export function montaje({ recorrido, paso }: Estado): Montaje {
  const momento = PASOS[recorrido][paso ?? 0] ?? QUIETO;
  return {
    metros: 0.01,
    pose: { mira: [0, 0, 1.2], distancia: 74, grados: -8, altura: 52 },
    solidos: [
      ...FILAS.flatMap((fila) => FILAS.map((columna) => ficha(fila, columna, momento))),
      ...hilos(momento),
      ...peon(momento),
      ...abrazadera(momento),
      ...tira(momento),
    ],
  };
}
