/** Dónde va cada cosa del árbol: la grada, lo que ocupa cada nodo en ella y en qué sitio cae cada pareja. */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { esFila, esNodo, esPareja, ramaDe } from './arbol.ts';
import type { Fila, Hueco, Nodo, Pareja } from './arbol.ts';
import { FUNCIONES } from './situaciones.ts';
import type { Estado, Sitio } from './situaciones.ts';

/* ---- Tablas en cuesta ---- */

const CUESTA = 35;
const [SENO, COSENO] = [Math.sin((CUESTA * Math.PI) / 180), Math.cos((CUESTA * Math.PI) / 180)] as const;
/** Lo que se corre desde el centro de la tabla, lo que sube desde su pie y lo que sale de su cara. */
export type EnLaTabla = readonly [corre: number, sube: number, sale: number];
export const punto = ([x, y, z]: V3, [corre, sube, sale]: EnLaTabla): V3 => [
  x + corre,
  y + sube * SENO + sale * COSENO,
  z - sube * COSENO + sale * SENO,
];
export const enCuesta = (
  id: string,
  pieza: string,
  pie: V3,
  en: EnLaTabla,
  mide: V3,
  material: Material,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, punto(pie, en), mide, material, {
    aparte: loQueSeAparta(pieza),
    ...mas,
    giro: [CUESTA, 0, 0],
  });

/** Al separar las piezas, cada una se despega de su escalón hacia quien mira, y las de fuera, además, hacia fuera. */
const APARTE: Readonly<Record<string, V3>> = {
  hash: [0, 1, -0.5],
  primeros: punto([0.7, 1, -0.5], [0, 0, 1.4]),
  segundos: punto([0, 1, -0.5], [0, 0, 1.4]),
  mapa: punto([0, 0, 0], [0, 0, 1.5]),
  pareja: punto([0, 0, 0], [0, 0, 0.8]),
  hijo: punto([-0.7, 0, 0], [0, 0, 1.2]),
  antes: punto([0.7, 0, 0], [0, 0, 1.2]),
  iguales: [0.7, 0, 1.4],
  completo: [-0.7, 0, 1.4],
};
export const loQueSeAparta = (pieza: string): V3 => APARTE[pieza] ?? [0, 0, 0];

export const CUERPO = 1.15;
export const TABLA = 0.3;
export const FICHA = { alto: 1.3, grueso: 0.3 } as const;
export const loQueMide = (texto: string, aire = 0.45): number => anchoDeLetra(texto, CUERPO) + aire;
export const escrito = (texto: string, mas: Partial<Impreso> = {}): Mas => ({
  impresos: [{ ...letra(texto, CUERPO), ...mas }],
});
export const CLARO = { tinta: 'claro' } as const;

/* ---- La grada ---- */

export const MITAD = 14.4;
const FONDO = -14;
const escalon = (
  cual: string,
  [desde, hasta]: readonly [number, number],
  [suelo, techo]: readonly [number, number],
  [detras, delante]: readonly [number, number],
): Solido =>
  caja(
    `grada/${cual}`,
    null,
    [(desde + hasta) / 2, suelo, (detras + delante) / 2],
    [hasta - desde, techo - suelo, delante - detras],
    'carton',
    { canto: 0.1, tono: suelo * 0.04 },
  );
const DE_LADO_A_LADO = [-MITAD - 0.3, MITAD + 0.3] as const;
/** Entre la tabla del nodo de abajo y la de antes queda un paso, por el que van los hilos que cruzan. */
export const PASILLO = -2.4;
/** Los nodos de abajo son más hondos que las parejas, y el escalón se alarga donde los hay. */
export function laGrada({ hijo, nieto }: Pick<Reparto, 'hijo' | 'nieto'>): readonly Solido[] {
  const bajoElNodo = (cual: string, desde: number, hasta: number): Solido =>
    escalon(cual, [desde, hasta], [1, 2.4], [-4.4, -2.95]);
  const { pie, ancho } = PUESTOS.nieto;
  return [
    escalon('mesa', DE_LADO_A_LADO, [-0.4, 0], [FONDO, 0.35]),
    escalon('abajo', DE_LADO_A_LADO, [0, 1], [FONDO, -1.5]),
    escalon('parejas', DE_LADO_A_LADO, [1, 2.4], [FONDO, -4.4]),
    escalon('raiz', DE_LADO_A_LADO, [2.4, 4.2], [FONDO, -7.5]),
    escalon('hash', DE_LADO_A_LADO, [4.2, 6.6], [FONDO, -10.9]),
    ...(hijo === null ? [] : [bajoElNodo('hijo', DE_LADO_A_LADO[0], PASILLO)]),
    ...(nieto === null ? [] : [bajoElNodo('nieto', pie[0] - ancho / 2 - 0.1, DE_LADO_A_LADO[1])]),
  ];
}
/** Dónde se apoya lo que va suelto en cada escalón. */
export const APOYO = {
  delante: { y: 0, z: 0 },
  abajo: { y: 1, z: -1.7 },
  parejas: { y: 2.4, z: -5.7 },
} as const;
type Apoyo = (typeof APOYO)[keyof typeof APOYO];

/* ---- Lo que ocupa cada nodo ---- */

/** Cómo se reparte la tabla de un nodo. Lo que va a lo ancho se cuenta desde su centro, y lo que sube, desde su pie. */
export interface Puesto {
  readonly pie: V3;
  readonly ancho: number;
  readonly largo: number;
  /** El borde derecho del mapa. */
  readonly acaba: number;
  readonly bit: number;
  readonly filas: { readonly huecos: number; readonly numeros: number | null; readonly bits: number };
  /** El centro de la fila de huecos. */
  readonly huecos: number;
}
export const BIT = 0.75;
export const HUECO = 2.2;
/** Con más ramas, los huecos y los números de las ramas no caben separados: van juntos y sin escribir. */
const CABEN = 10;
export const vanJuntos = (cuantos: number): boolean => cuantos > CABEN;
const DE_UN_NODO = {
  ancho: 11.4,
  largo: 4.1,
  acaba: 5.5,
  bit: 0.344,
  filas: { huecos: 0.85, numeros: 2.25, bits: 3.35 },
  huecos: 0,
} as const;
export const PUESTOS: Readonly<Record<Sitio, Puesto>> = {
  ahora: {
    ...DE_UN_NODO,
    pie: [0, 4.2, -7.6],
    ancho: 2 * MITAD,
    largo: 4.2,
    acaba: MITAD - 0.2,
    bit: BIT,
    huecos: 4.6,
  },
  hijo: { ...DE_UN_NODO, pie: [-8.75, 2.4, -3.1] },
  // Algo más ancha, para que quepa el número de la rama 0, que está en el borde.
  nieto: { ...DE_UN_NODO, pie: [8.6, 2.4, -3.1], ancho: 11.8 },
  antes: {
    pie: [6.3, 1, -1.7],
    ancho: 16.2,
    largo: 3.05,
    acaba: 7.9,
    bit: 0.362,
    filas: { huecos: 2.25, numeros: null, bits: 0.85 },
    huecos: 1.8,
  },
};
/** Lo que se corre el centro de un bit. El 0 está a la derecha, como en el hash. */
export const enElBit = ({ acaba, bit }: Puesto, cual: number): number => acaba - (cual + 0.5) * bit;
/** Y el de un hueco. Si van juntos, el 0 queda pegado a la derecha. */
export const enElHueco = ({ acaba, huecos }: Puesto, cual: number, cuantos: number): number =>
  vanJuntos(cuantos) ? acaba - (cual + 0.5) * BIT : huecos + ((cuantos - 1) / 2 - cual) * HUECO;

/* ---- Las parejas ---- */

export const idDe = ({ clave, vale }: Pareja): string => `pareja/${clave}/${String(vale)}`;
/** Una pareja, con lo que miden su clave y su valor. En las que van en peine solo se dibuja la clave. */
export interface Ficha {
  readonly pareja: Pareja;
  readonly clave: number;
  readonly valor: number;
  readonly seLee: boolean;
}
export const fichaDe = (pareja: Pareja): Ficha => ({
  pareja,
  clave: loQueMide(pareja.clave),
  valor: loQueMide(String(pareja.vale), 0.35),
  seLee: true,
});
const loQueOcupa = ({ clave, valor }: Ficha): number => clave + valor;

/** El centro de cada ficha de una fila, en medio de su trozo de grada. A lo ancho, cada una pide lo suyo. */
function repartidas(
  fichas: readonly Ficha[],
  [desde, hasta]: readonly [number, number],
  maximo: number,
): readonly number[] {
  const anchos = fichas.map(loQueOcupa);
  const ocupan = anchos.reduce((suma, uno) => suma + uno, 0);
  const aire = Math.min(maximo, (hasta - desde - ocupan) / Math.max(1, fichas.length - 1));
  let va = (desde + hasta - ocupan - aire * (fichas.length - 1)) / 2;
  return anchos.map((uno) => {
    const centro = va + uno / 2;
    va += uno + aire;
    return centro;
  });
}
/** Cuando son muchas, cada una debajo de su hueco. Se lee solo la última, que sobresale por la izquierda. */
const enPeine = (
  parejas: readonly Pareja[],
  ultima: Pareja | undefined,
): readonly (readonly [Ficha, number])[] =>
  parejas.map((pareja, i) => {
    const seLee = pareja === ultima;
    const clave = seLee ? loQueMide(pareja.clave, 0.3) : 0.62;
    const derecha = PUESTOS.ahora.acaba - (parejas.length - 1 - i) * BIT - 0.05;
    return [{ pareja, clave, valor: 0, seLee }, derecha - clave / 2];
  });

/** Una ficha y el punto de la grada en el que se apoya. */
export type EnSuSitio = readonly [Ficha, V3];
export interface Reparto {
  readonly hijo: Nodo | null;
  readonly nieto: Nodo | null;
  readonly fila: Fila | null;
  /** Las parejas que hay en los nodos, por su nombre. */
  readonly pies: ReadonlyMap<string, EnSuSitio>;
  /** Dónde está la raíz de antes: a la derecha del nodo de abajo o, si no lo hay, en medio. */
  readonly antes: Puesto;
}
export const primero = <T extends Hueco>(
  nodos: readonly Nodo[],
  es: (hueco: Hueco) => hueco is T,
): T | null => nodos.flatMap(({ huecos }) => huecos.filter(es))[0] ?? null;
const suyas = (nodo: Nodo | null): readonly Pareja[] => (nodo?.huecos ?? []).filter(esPareja).toReversed();

export function repartir({ antes, ahora, funcion, falta }: Estado): Reparto {
  const raices = antes === null ? [ahora] : [antes, ahora];
  const hijo = primero(raices, esNodo);
  const nieto = hijo === null ? null : primero([hijo], esNodo);
  const deAbajo = [...suyas(hijo), ...suyas(nieto)];
  const deLaRaiz = [...new Set(raices.flatMap(suyas))]
    .filter((una) => !deAbajo.includes(una))
    .toSorted((una, otra) => ramaDe(FUNCIONES[funcion](otra.clave)) - ramaDe(FUNCIONES[funcion](una.clave)));
  const yaEsta = (una: Pareja): boolean => !falta.includes('pareja') || suyas(antes).includes(una);
  const poner = (
    parejas: readonly Pareja[],
    sitio: readonly [number, number],
    { y, z }: Apoyo,
  ): readonly (readonly [string, EnSuSitio])[] => {
    const fichas = parejas.map(fichaDe);
    // Las de un lado a otro van juntas, para que en un teléfono se puedan ver todas de cerca.
    const equis = repartidas(fichas, sitio, parejas.length > 3 ? 0.4 : 1.4);
    const enFila = vanJuntos(parejas.length)
      ? enPeine(parejas, parejas.find(yaEsta))
      : fichas.map((ficha, i) => [ficha, equis[i] ?? 0] as const);
    return enFila.map(([ficha, x]) => [idDe(ficha.pareja), [ficha, [x, y, z]]]);
  };
  const enMedio = hijo === null && !raices.some(({ huecos }) => vanJuntos(huecos.length));
  return {
    hijo,
    nieto,
    fila: primero(raices, esFila),
    pies: new Map([
      ...poner(suyas(hijo), nieto === null ? [-MITAD, -3] : [-8, -3], APOYO.abajo),
      ...poner(suyas(nieto), [3.8, MITAD], APOYO.abajo),
      ...poner(deLaRaiz, hijo === null ? [-MITAD, MITAD] : [-1.7, MITAD], APOYO.parejas),
    ]),
    antes: enMedio
      ? { ...PUESTOS.antes, pie: [0, PUESTOS.antes.pie[1], PUESTOS.antes.pie[2]] }
      : PUESTOS.antes,
  };
}

/** La fila de las que tienen el mismo hash: delante, como muestra, o en su sitio del árbol. */
export const DE_LA_FILA = {
  largo: 1.75,
  delante: [5, APOYO.delante.y, APOYO.delante.z],
  enElArbol: [0, APOYO.parejas.y, APOYO.parejas.z + 0.3],
} as const satisfies Readonly<Record<string, V3 | number>>;
const ENTRE_IGUALES = 0.3;
export const enLaFila = ({ iguales }: Fila) => {
  const fichas = iguales.map(fichaDe);
  return {
    fichas,
    equis: repartidas(fichas, [-MITAD, MITAD], ENTRE_IGUALES),
    ancho: fichas.reduce((suma, una) => suma + loQueOcupa(una) + ENTRE_IGUALES, ENTRE_IGUALES),
  };
};

/** A la derecha o a la izquierda de una ficha, el centro de otra que se le pone al lado. */
export const alLado = (ficha: Ficha, ancho: number): number => (loQueOcupa(ficha) + ancho) / 2 + 0.5;
