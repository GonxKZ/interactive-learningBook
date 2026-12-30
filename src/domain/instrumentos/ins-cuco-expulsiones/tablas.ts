/** Las dos tablas del capítulo, como en `cuco.cpp`: en la primera la casilla es la cifra de las unidades y en la segunda, la de las decenas. */
/** Las expulsiones que aguanta el programa antes de rendirse. */
export const TOPE = 12;

/** 0 es la primera tabla y 1, la segunda. */
export type Tabla = 0 | 1;
export type Tablas = readonly [readonly (number | null)[], readonly (number | null)[]];

export interface Sitio {
  readonly tabla: Tabla;
  readonly casilla: number;
}

/** Las primeras casillas de cada tabla, sin ninguna clave. Con diez están todas. */
export function sinNada(cuantas: number): Tablas {
  const vacias: readonly null[] = Array.from({ length: cuantas }, () => null);
  return [vacias, vacias];
}

export const casillaDe = (clave: number, tabla: Tabla): number =>
  tabla === 0 ? clave % 10 : Math.floor(clave / 10);

/** Un número de una o dos cifras que tiene su casilla en las dos tablas. El 0 no vale: en el programa quiere decir «vacía». */
export const esClave = ([primera, segunda]: Tablas, numero: number): boolean =>
  Number.isInteger(numero) &&
  numero > 0 &&
  casillaDe(numero, 0) < primera.length &&
  casillaDe(numero, 1) < segunda.length;

export const laOtra = (tabla: Tabla): Tabla => (tabla === 0 ? 1 : 0);

export const loQueHay = (tablas: Tablas, { tabla, casilla }: Sitio): number | null =>
  tablas[tabla][casilla] ?? null;

/** Dónde está una clave, si está. Son dos casillas que mirar, y ninguna más. */
export function dondeEsta(tablas: Tablas, clave: number): Sitio | null {
  const sitios = ([0, 1] as const).map((tabla) => ({ tabla, casilla: casillaDe(clave, tabla) }));
  return sitios.find((sitio) => loQueHay(tablas, sitio) === clave) ?? null;
}

export const clavesDentro = (tablas: Tablas): readonly number[] =>
  tablas.flatMap((tabla) => tabla.filter((clave) => clave !== null));

/** Deja una clave en su casilla. Quien estuviera se queda fuera. */
export function dejar(tablas: Tablas, clave: number, tabla: Tabla): Tablas {
  const casilla = casillaDe(clave, tabla);
  const con = (filas: readonly (number | null)[]) =>
    filas.map((antes, lugar) => (lugar === casilla ? clave : antes));
  return tabla === 0 ? [con(tablas[0]), tablas[1]] : [tablas[0], con(tablas[1])];
}

export interface Grupo {
  readonly claves: readonly number[];
  readonly casillas: readonly Sitio[];
}

const mismo = (uno: Sitio, otro: Sitio): boolean => uno.tabla === otro.tabla && uno.casilla === otro.casilla;

/** Las claves que se disputan casillas con una, directamente o a través de otras, y las casillas que se disputan. */
export function grupoDe(todas: readonly number[], clave: number): Grupo {
  const claves = [clave];
  const casillas: Sitio[] = [];
  for (const una of claves) {
    for (const tabla of [0, 1] as const) {
      const sitio: Sitio = { tabla, casilla: casillaDe(una, tabla) };
      if (casillas.some((visto) => mismo(visto, sitio))) continue;
      casillas.push(sitio);
      claves.push(
        ...todas.filter((otra) => casillaDe(otra, tabla) === sitio.casilla && !claves.includes(otra)),
      );
    }
  }
  return { claves, casillas };
}
