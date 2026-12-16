/**
 * Qué cambia entre dos versiones de un trozo de código: líneas enteras y, dentro de una línea
 * modificada, las palabras exactas.
 *
 * Usa el algoritmo de Myers (1986), el mismo que `diff` y Git: encuentra el camino más corto de
 * inserciones y borrados entre las dos listas, en un tiempo que crece con el número de diferencias y no
 * con el tamaño de los archivos.
 */
import type { LineaDeFuente } from './fragmento.ts';

export type Cambio =
  | { readonly tipo: 'igual'; readonly antes: number; readonly despues: number }
  | { readonly tipo: 'quitada'; readonly antes: number }
  | { readonly tipo: 'anadida'; readonly despues: number };

/** Posiciones desde 0 de la primera lista (`antes`) y de la segunda (`despues`). */
export function comparar<T>(antes: readonly T[], despues: readonly T[]): readonly Cambio[] {
  const n = antes.length;
  const m = despues.length;
  const maximo = n + m;
  // `v[k]` es hasta dónde se ha llegado en la primera lista por la diagonal k = x − y.
  const v = new Map<number, number>([[1, 0]]);
  const rastro: ReadonlyMap<number, number>[] = [];

  buscar: for (let d = 0; d <= maximo; d++) {
    rastro.push(new Map(v));
    for (let k = -d; k <= d; k += 2) {
      const bajar = k === -d || (k !== d && (v.get(k - 1) ?? 0) < (v.get(k + 1) ?? 0));
      let x = bajar ? (v.get(k + 1) ?? 0) : (v.get(k - 1) ?? 0) + 1;
      let y = x - k;
      while (x < n && y < m && antes[x] === despues[y]) {
        x++;
        y++;
      }
      v.set(k, x);
      if (x >= n && y >= m) break buscar;
    }
  }

  // Se recorre el rastro hacia atrás para recuperar el camino.
  const camino: Cambio[] = [];
  let x = n;
  let y = m;
  for (let d = rastro.length - 1; d >= 0; d--) {
    const anterior = rastro[d] ?? new Map<number, number>();
    const k = x - y;
    const bajar = k === -d || (k !== d && (anterior.get(k - 1) ?? 0) < (anterior.get(k + 1) ?? 0));
    const kPrevia = bajar ? k + 1 : k - 1;
    const xPrevia = anterior.get(kPrevia) ?? 0;
    const yPrevia = xPrevia - kPrevia;
    while (x > xPrevia && y > yPrevia) {
      x--;
      y--;
      camino.push({ tipo: 'igual', antes: x, despues: y });
    }
    if (d > 0) {
      if (bajar) camino.push({ tipo: 'anadida', despues: --y });
      else camino.push({ tipo: 'quitada', antes: --x });
    }
  }
  // Con este desempate, dentro de cada tramo de cambios lo quitado sale antes que lo añadido, como en
  // `diff -u`. Una propiedad lo vigila.
  return camino.reverse();
}

/** Palabras (letras, cifras y `_`), tramos de espacios y cada signo por separado. */
export function trocear(linea: string): readonly string[] {
  return linea.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu) ?? [];
}

/** Tramo de caracteres de una línea, desde 0, sin incluir el final. */
export interface TramoDeTexto {
  readonly desde: number;
  readonly hasta: number;
}

export type Renglon =
  | { readonly tipo: 'igual'; readonly antes: LineaDeFuente; readonly despues: LineaDeFuente }
  | {
      readonly tipo: 'quitada' | 'anadida';
      readonly linea: LineaDeFuente;
      readonly cambios: readonly TramoDeTexto[];
    };

/**
 * Por debajo de esta parte en común, dos líneas son distintas y no tiene sentido señalar palabras: se
 * señalaría casi todo y no se vería nada.
 */
const PARECIDO_MINIMO = 0.5;

function tramosCambiados(trozos: readonly string[], cambiados: ReadonlySet<number>): readonly TramoDeTexto[] {
  const tramos: TramoDeTexto[] = [];
  let posicion = 0;
  trozos.forEach((trozo, indice) => {
    const desde = posicion;
    posicion += trozo.length;
    if (!cambiados.has(indice)) return;
    const ultimo = tramos.at(-1);
    if (ultimo?.hasta === desde) tramos[tramos.length - 1] = { desde: ultimo.desde, hasta: posicion };
    else tramos.push({ desde, hasta: posicion });
  });
  // El blanco de los bordes no se señala: un subrayado bajo un espacio parece un guion bajo.
  const texto = trozos.join('');
  const blanco = (indice: number): boolean => /\s/u.test(texto.charAt(indice));
  return tramos.flatMap(({ desde, hasta }) => {
    let inicio = desde;
    let fin = hasta;
    while (inicio < fin && blanco(inicio)) inicio += 1;
    while (fin > inicio && blanco(fin - 1)) fin -= 1;
    return fin > inicio ? [{ desde: inicio, hasta: fin }] : [];
  });
}

/** Las palabras que cambian entre dos líneas emparejadas, o nada si apenas se parecen. */
function palabrasCambiadas(
  antes: string,
  despues: string,
): { readonly quitadas: readonly TramoDeTexto[]; readonly anadidas: readonly TramoDeTexto[] } {
  const a = trocear(antes);
  const b = trocear(despues);
  const cambios = comparar(a, b);
  const comun = cambios.reduce((suma, c) => suma + (c.tipo === 'igual' ? (a[c.antes]?.length ?? 0) : 0), 0);
  if (comun < PARECIDO_MINIMO * Math.max(antes.length, despues.length)) return { quitadas: [], anadidas: [] };
  const quitadas = new Set(cambios.flatMap((c) => (c.tipo === 'quitada' ? [c.antes] : [])));
  const anadidas = new Set(cambios.flatMap((c) => (c.tipo === 'anadida' ? [c.despues] : [])));
  return { quitadas: tramosCambiados(a, quitadas), anadidas: tramosCambiados(b, anadidas) };
}

/**
 * Las dos versiones como una sola lista para leer de arriba abajo. En cada tramo de cambios, la primera
 * línea quitada se empareja con la primera añadida, la segunda con la segunda, y así: de cada pareja se
 * señalan las palabras que cambian.
 */
export function compararVersiones(
  antes: readonly LineaDeFuente[],
  despues: readonly LineaDeFuente[],
): readonly Renglon[] {
  const cambios = comparar(
    antes.map(({ texto }) => texto),
    despues.map(({ texto }) => texto),
  );
  const renglones: Renglon[] = [];
  let quitadas: LineaDeFuente[] = [];
  let anadidas: LineaDeFuente[] = [];

  const cerrarTramo = (): void => {
    const parejas = quitadas.map((linea, i) => {
      const otra = anadidas[i];
      return otra === undefined ? null : palabrasCambiadas(linea.texto, otra.texto);
    });
    quitadas.forEach((linea, i) =>
      renglones.push({ tipo: 'quitada', linea, cambios: parejas[i]?.quitadas ?? [] }),
    );
    anadidas.forEach((linea, i) =>
      renglones.push({ tipo: 'anadida', linea, cambios: parejas[i]?.anadidas ?? [] }),
    );
    quitadas = [];
    anadidas = [];
  };

  for (const cambio of cambios) {
    if (cambio.tipo === 'quitada') {
      const linea = antes[cambio.antes];
      if (linea !== undefined) quitadas.push(linea);
    } else if (cambio.tipo === 'anadida') {
      const linea = despues[cambio.despues];
      if (linea !== undefined) anadidas.push(linea);
    } else {
      cerrarTramo();
      const a = antes[cambio.antes];
      const b = despues[cambio.despues];
      if (a !== undefined && b !== undefined) renglones.push({ tipo: 'igual', antes: a, despues: b });
    }
  }
  cerrarTramo();
  return renglones;
}
