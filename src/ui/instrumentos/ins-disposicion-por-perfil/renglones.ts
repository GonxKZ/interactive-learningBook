/** El código en renglones de 64 bytes, que es lo que cabe en una línea de la caché, y los saltos entre ellos. */
import { compilada, LINEA } from '#dominio/instrumentos/ins-disposicion-por-perfil/funcion.ts';
import type {
  Funcion,
  Parte,
  Sitio,
  Tramo,
  Zona,
} from '#dominio/instrumentos/ins-disposicion-por-perfil/funcion.ts';
import type { Perfil } from '#dominio/instrumentos/ins-disposicion-por-perfil/perfil.ts';

/** Cuántos renglones hacen falta para cada parte. */
export type Filas = Readonly<Record<Parte, number>>;

export const filasDe = ({ trozos }: Funcion): Filas => {
  const ultima = (cual: Parte): number =>
    Math.max(0, ...trozos.filter(({ parte }) => parte === cual).map(({ byte, mide }) => byte + mide));
  return { seguida: Math.ceil(ultima('seguida') / LINEA), aparte: Math.ceil(ultima('aparte') / LINEA) };
};

/** Las que caben a la vez en todas esas funciones, para que al cambiar de una a otra no se mueva nada. */
export const filasDeTodas = (perfiles: readonly (Perfil | null)[]): Filas =>
  perfiles
    .map((perfil) => filasDe(compilada(perfil)))
    .reduce((una, otra) => ({
      seguida: Math.max(una.seguida, otra.seguida),
      aparte: Math.max(una.aparte, otra.aparte),
    }));

/** Lo que separa las dos partes, en renglones. */
export const SEPARACION = 0.6;

/** A qué altura va un renglón, contando desde arriba y en renglones. */
const alturaDe = (parte: Parte, linea: number, filas: Filas): number =>
  parte === 'seguida' ? linea : filas.seguida + SEPARACION + linea;

/** Un trozo de renglón: a qué altura está, en qué byte del renglón empieza y cuántos ocupa. */
export interface Pedazo {
  readonly alto: number;
  readonly desde: number;
  readonly mide: number;
}

/** Unos bytes seguidos, partidos por donde se acaba cada renglón. */
export function partir({ parte, byte }: Sitio, mide: number, filas: Filas): readonly Pedazo[] {
  const [primera, ultima] = [Math.floor(byte / LINEA), Math.floor((byte + mide - 1) / LINEA)];
  return Array.from({ length: ultima - primera + 1 }, (_, cual) => {
    const linea = primera + cual;
    const desde = Math.max(byte, linea * LINEA);
    const hasta = Math.min(byte + mide, (linea + 1) * LINEA);
    return { alto: alturaDe(parte, linea, filas), desde: desde - linea * LINEA, mide: hasta - desde };
  });
}

export interface PedazoDeZona extends Pedazo {
  readonly zona: Zona;
  /** El más ancho de su zona, que es el que se toca. */
  readonly elMayor: boolean;
}

export function pedazosDe({ trozos }: Funcion, filas: Filas): readonly PedazoDeZona[] {
  const todos = trozos.flatMap((trozo) =>
    partir(trozo, trozo.mide, filas).map((pedazo) => ({ ...pedazo, zona: trozo.zona })),
  );
  const mayores = new Map<Zona, (typeof todos)[number]>();
  for (const pedazo of todos) {
    if (pedazo.mide > (mayores.get(pedazo.zona)?.mide ?? 0)) mayores.set(pedazo.zona, pedazo);
  }
  return todos.map((pedazo) => ({ ...pedazo, elMayor: mayores.get(pedazo.zona) === pedazo }));
}

export const hechosDe = (tramos: readonly Tramo[], filas: Filas): readonly Pedazo[] =>
  tramos.flatMap(({ desde, salto }) => partir(desde, salto.detras.byte - desde.byte, filas));

// — Los saltos ———————————————————————————————————————————————————————————————————————————————————————

/** Un salto dentro del mismo renglón. Va por debajo de él. */
export interface PorDebajo {
  readonly por: 'debajo';
  readonly alto: number;
  readonly desde: number;
  readonly hasta: number;
}

/** Un salto de un renglón a otro. Va por el margen, como en los listados de un desensamblador. */
export interface PorElMargen {
  readonly por: 'margen';
  /** Cuánto se aparta. El 0 es el más pegado al código. */
  readonly carril: number;
  /** A qué altura sale y a cuál llega, en renglones. */
  readonly sale: number;
  readonly llega: number;
}

export type Flecha = PorDebajo | PorElMargen;

/** El código ocupa de cada renglón esta parte, contando desde arriba. */
const ARRIBA = 0.08;
const ALTO = 0.7;

const redondo = (numero: number): number => Math.round(numero * 1000) / 1000;

interface Arco {
  readonly tramo: number;
  readonly de: number;
  readonly a: number;
}

const largo = ({ de, a }: Arco): number => Math.abs(a - de);
const coinciden = (uno: Arco, otro: Arco): boolean =>
  Math.min(uno.de, uno.a) < Math.max(otro.de, otro.a) && Math.min(otro.de, otro.a) < Math.max(uno.de, uno.a);

/** Los cortos van pegados al código, y cada uno en el primer carril que tenga libre. */
function conCarril(arcos: readonly Arco[]): readonly (Arco & { readonly carril: number })[] {
  const puestos: (Arco & { readonly carril: number })[] = [];
  for (const arco of arcos.toSorted((uno, otro) => largo(uno) - largo(otro) || uno.tramo - otro.tramo)) {
    const ocupados = puestos.filter((otro) => coinciden(otro, arco)).map(({ carril }) => carril);
    let carril = 0;
    while (ocupados.includes(carril)) carril++;
    puestos.push({ ...arco, carril });
  }
  return puestos;
}

/**
 * La flecha de cada tramo de un camino, o `null` si acaba volviendo a quien llamó. En un renglón se enganchan primero los
 * que vienen de más arriba, el de dentro el primero, y debajo los que van más abajo, el de fuera el primero. Así, los que
 * van entre los mismos renglones quedan uno dentro de otro.
 */
export function flechasDe(camino: readonly Tramo[], filas: Filas): readonly (Flecha | null)[] {
  const extremos = camino.map(({ salto: { detras, adonde } }) => {
    if (adonde === null) return null;
    const [sale, llega] = [Math.floor((detras.byte - 1) / LINEA), Math.floor(adonde.byte / LINEA)];
    return {
      de: alturaDe(detras.parte, sale, filas),
      a: alturaDe(adonde.parte, llega, filas),
      desde: detras.byte - sale * LINEA,
      hasta: adonde.byte - llega * LINEA,
    };
  });
  const arcos = conCarril(
    extremos.flatMap((uno, tramo) =>
      uno === null || uno.de === uno.a ? [] : [{ tramo, de: uno.de, a: uno.a }],
    ),
  );
  const engancheDe = (tramo: number, alto: number): number => {
    const suyos = arcos
      .filter(({ de, a }) => de === alto || a === alto)
      .map((arco) => ({ ...arco, haciaAbajo: Math.max(arco.de, arco.a) > alto }))
      .toSorted(
        (uno, otro) =>
          Number(uno.haciaAbajo) - Number(otro.haciaAbajo) ||
          (uno.haciaAbajo ? otro.carril - uno.carril : uno.carril - otro.carril),
      );
    const cual = suyos.findIndex((arco) => arco.tramo === tramo);
    return redondo(alto + ARRIBA + (ALTO * (cual + 0.5)) / suyos.length);
  };
  return extremos.map((uno, tramo): Flecha | null => {
    if (uno === null) return null;
    const { de, a, desde, hasta } = uno;
    const carril = arcos.find((arco) => arco.tramo === tramo)?.carril;
    return carril === undefined
      ? { por: 'debajo', alto: de, desde, hasta }
      : { por: 'margen', carril, sale: engancheDe(tramo, de), llega: engancheDe(tramo, a) };
  });
}

/** El margen de los saltos, en píxeles. */
export const MARGEN = 30;
const PRIMER_CARRIL = 9;
const ENTRE_CARRILES = 4.5;
const PUNTA = 7;

/** El trazo de un salto. Los del margen, en píxeles a lo ancho, y los de debajo, en bytes. */
export function trazaDe(flecha: Flecha): string {
  if (flecha.por === 'debajo') {
    const { alto, desde, hasta } = flecha;
    const [sale, hondo] = [redondo(alto + ARRIBA + ALTO), redondo(alto + 1.15)];
    return `M${desde} ${sale}C${desde} ${hondo} ${hasta} ${hondo} ${hasta} ${sale}`;
  }
  const { carril, sale, llega } = flecha;
  const lejos = PRIMER_CARRIL + carril * ENTRE_CARRILES;
  const esquina = llega > sale ? 0.1 : -0.1;
  return [
    `M0 ${sale}H${lejos - 4}`,
    `Q${lejos} ${sale} ${lejos} ${redondo(sale + esquina)}`,
    `V${redondo(llega - esquina)}`,
    `Q${lejos} ${llega} ${lejos - 4} ${llega}H${Math.min(PUNTA, lejos - 4)}`,
  ].join('');
}

/** El byte por el que se sigue. */
export function cursorDe(sitio: Sitio, filas: Filas): { readonly alto: number; readonly desde: number } {
  const linea = Math.floor(sitio.byte / LINEA);
  return { alto: alturaDe(sitio.parte, linea, filas), desde: sitio.byte - linea * LINEA };
}
