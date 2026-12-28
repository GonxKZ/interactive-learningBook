/**
 * Las dos maneras de ordenar, tal como están escritas en las bibliotecas. `qsort` de glibc parte el array en dos mitades,
 * las ordena y las mezcla en un sitio aparte. `std::sort` de libstdc++, con dieciséis elementos o menos, va insertando cada
 * uno entre los anteriores.
 */
import { LISTAS } from './estado.ts';
import type { Configuracion, Manera, Pareja } from './estado.ts';

type Notas = readonly number[];

/** Detrás de la última hay un cero, que es lo que encuentra quien lee más de la cuenta. */
const notaEn = (notas: Notas, lugar: number): number => notas[lugar] ?? 0;

/** Los ocho bytes de dos notas seguidas, leídos como un solo `double`. El orden de los bytes es el de x86. */
export function comoDouble(primera: number, segunda: number): number {
  const bytes = new DataView(new ArrayBuffer(8));
  bytes.setInt32(0, primera, true);
  bytes.setInt32(4, segunda, true);
  return bytes.getFloat64(0, true);
}

const leer = (manera: Manera, notas: Notas, lugar: number): number =>
  manera === 'qsort-double'
    ? comoDouble(notaEn(notas, lugar), notaEn(notas, lugar + 1))
    : notaEn(notas, lugar);

const enSuSitio = (notas: readonly (number | null)[], desde: number): readonly (number | null)[] =>
  Array.from({ length: 8 }, (_, i) => notas[i - desde] ?? null);

/** Ordena las que hay entre `desde` y `hasta`, y apunta cada pareja. Devuelve cómo queda el array. */
function mezclar(manera: Manera, notas: Notas, desde: number, hasta: number, apunta: Pareja[]): Notas {
  if (hasta - desde <= 1) return notas;
  const medio = desde + Math.floor((hasta - desde) / 2);
  const mitades = mezclar(manera, mezclar(manera, notas, desde, medio, apunta), medio, hasta, apunta);
  const juntas: number[] = [];
  let [i, j] = [desde, medio];
  while (i < medio && j < hasta) {
    const lee = [leer(manera, mitades, i), leer(manera, mitades, j)] as const;
    const suyas = [notaEn(mitades, i), notaEn(mitades, j)] as const;
    // Si da igual, va antes la de la primera mitad.
    const antes = lee[0] <= lee[1] ? suyas[0] : suyas[1];
    apunta.push({
      uno: i,
      otro: j,
      lee,
      notas: suyas,
      antes,
      array: mitades,
      aparte: enSuSitio(juntas, desde),
    });
    juntas.push(antes);
    if (lee[0] <= lee[1]) i += 1;
    else j += 1;
  }
  // Las que sobran de la primera mitad van detrás. Las de la segunda ya están en su sitio.
  juntas.push(...mitades.slice(i, medio));
  return [...mitades.slice(0, desde), ...juntas, ...mitades.slice(desde + juntas.length)];
}

const conHueco = (notas: Notas, hueco: number): readonly (number | null)[] =>
  notas.map((nota, i) => (i === hueco ? null : nota));

/** Coloca una nota entre las de su izquierda, que ya están en orden. */
function insertar(notas: Notas, lugar: number, apunta: Pareja[]): Notas {
  const nota = notaEn(notas, lugar);
  const sinElla = notas.filter((_, i) => i !== lugar);
  const primera = notaEn(notas, 0);
  const compara = (con: number, uno: Pareja['uno'], otro: number, array: Pareja['array']): boolean => {
    const aparte = uno === 'fuera' ? enSuSitio([nota], lugar) : enSuSitio([], 0);
    apunta.push({
      uno,
      otro,
      lee: [nota, con],
      notas: [nota, con],
      antes: nota < con ? nota : con,
      array,
      aparte,
    });
    return nota < con;
  };
  // Antes que nada, con la primera. Si va delante de ella, las demás se corren un sitio de golpe.
  if (compara(primera, lugar, 0, notas)) return [nota, ...sinElla];
  let hueco = lugar;
  const corridas = [...notas];
  while (compara(notaEn(corridas, hueco - 1), 'fuera', hueco - 1, conHueco(corridas, hueco))) {
    corridas[hueco] = notaEn(corridas, hueco - 1);
    hueco -= 1;
  }
  corridas[hueco] = nota;
  return corridas;
}

export interface Orden {
  readonly parejas: readonly Pareja[];
  readonly final: Notas;
}

/** Todas las parejas que se comparan, y cómo acaban las notas. */
export function ordenar({ manera, lista }: Configuracion): Orden {
  const notas: Notas = LISTAS[lista];
  const parejas: Pareja[] = [];
  const final =
    manera === 'sort'
      ? notas.reduce<Notas>(
          (hechas, _, lugar) => (lugar === 0 ? hechas : insertar(hechas, lugar, parejas)),
          notas,
        )
      : mezclar(manera, notas, 0, notas.length, parejas);
  return { parejas, final };
}

export const estaEnOrden = (notas: Notas): boolean =>
  notas.every((nota, i) => i === 0 || notaEn(notas, i - 1) <= nota);

/** Las comparaciones que hizo cada una con los cinco millones de números del capítulo. */
export const CON_CINCO_MILLONES = { qsort: 105_049_088, sort: 135_889_381 } as const;
