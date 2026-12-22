/**
 * El hilo de una obra: de qué respuesta en respuesta se llega hasta ella y qué vino después.
 *
 * De un momento pueden salir varias respuestas y a uno pueden llegar varias. El hilo es una sola línea, la
 * más larga que pasa por él; a igual longitud, la que empieza antes o la que llega más tarde. Las demás se
 * dan aparte, en cada paso, para poder cambiar de hilo.
 */
import type { Respuesta, Respuestas } from './respuestas.ts';

export interface Paso {
  /** El momento, por su lugar en la lista. */
  readonly momento: number;
  /** La respuesta que lleva al paso siguiente, o `null` en el último. */
  readonly sigue: Respuesta | null;
  /** Las otras respuestas que llegan aquí o salen de aquí y no están en el hilo. */
  readonly otras: readonly Respuesta[];
}

interface Tramo {
  readonly largo: number;
  /** El momento en el que acaba la línea por ese lado. */
  readonly extremo: number;
  readonly por: Respuesta | null;
}

export interface Hilos {
  /** El hilo que pasa por un momento, del más antiguo al más reciente. Un momento sin respuestas va solo. */
  readonly por: (momento: number) => readonly Paso[];
}

/**
 * Las respuestas van siempre de un momento a otro posterior de la lista, así que basta recorrerla una vez
 * en cada sentido para saber cuál es la línea más larga que llega a cada momento y la que sale de él.
 */
export function prepararHilos({ momentos, respuestas }: Omit<Respuestas, 'sucesiones'>): Hilos {
  const solo = (momento: number): Tramo => ({ largo: 0, extremo: momento, por: null });
  const antes = momentos.map((_, momento) => solo(momento));
  const despues = momentos.map((_, momento) => solo(momento));
  const llegan = momentos.map((): Respuesta[] => []);
  const salen = momentos.map((): Respuesta[] => []);
  for (const respuesta of respuestas) {
    llegan[respuesta.hacia]?.push(respuesta);
    salen[respuesta.desde]?.push(respuesta);
  }

  const mejor = (
    candidatas: readonly Respuesta[],
    otro: (respuesta: Respuesta) => Tramo | undefined,
    prefiere: (a: number, b: number) => boolean,
    actual: Tramo,
  ): Tramo =>
    candidatas.reduce((elegido, por) => {
      const tramo = otro(por);
      if (tramo === undefined) return elegido;
      const largo = tramo.largo + 1;
      const gana =
        largo > elegido.largo || (largo === elegido.largo && prefiere(tramo.extremo, elegido.extremo));
      return gana ? { largo, extremo: tramo.extremo, por } : elegido;
    }, actual);

  for (let k = 0; k < momentos.length; k += 1) {
    antes[k] = mejor(
      llegan[k] ?? [],
      ({ desde }) => antes[desde],
      (a, b) => a < b,
      solo(k),
    );
  }
  for (let k = momentos.length - 1; k >= 0; k -= 1) {
    despues[k] = mejor(
      salen[k] ?? [],
      ({ hacia }) => despues[hacia],
      (a, b) => a > b,
      solo(k),
    );
  }

  return {
    por: (momento) => {
      if (momentos[momento] === undefined) return [];
      const linea: Respuesta[] = [];
      for (let por = antes[momento]?.por ?? null; por !== null; por = antes[por.desde]?.por ?? null) {
        linea.unshift(por);
      }
      for (let por = despues[momento]?.por ?? null; por !== null; por = despues[por.hacia]?.por ?? null) {
        linea.push(por);
      }
      const paradas = [linea[0]?.desde ?? momento, ...linea.map(({ hacia }) => hacia)];
      return paradas.map((parada, k) => ({
        momento: parada,
        sigue: linea[k] ?? null,
        otras: [...(llegan[parada] ?? []), ...(salen[parada] ?? [])].filter((una) => !linea.includes(una)),
      }));
    },
  };
}

/** Los momentos que documenta una obra, del más antiguo al más reciente. */
export function momentosDe({ momentos }: Pick<Respuestas, 'momentos'>, obra: number): readonly number[] {
  return momentos.flatMap(({ obras }, momento) => (obras.includes(obra) ? [momento] : []));
}

/**
 * El hilo que se enseña al elegir una obra: el más largo de los que pasan por los momentos que documenta. Si
 * no documenta ninguno, ninguno.
 */
export function hiloDeObra(
  respuestas: Pick<Respuestas, 'momentos'>,
  hilos: Hilos,
  obra: number,
): readonly Paso[] {
  return momentosDe(respuestas, obra)
    .map((momento) => hilos.por(momento))
    .reduce<readonly Paso[]>((largo, otro) => (otro.length > largo.length ? otro : largo), []);
}
