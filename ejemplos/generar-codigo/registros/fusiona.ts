// Fundir en uno los dos lados de una copia, para que la copia sobre.
import { elige, type Apartado } from './colorea.ts';
import type { Grafo } from './vivos.ts';

export type Copia = readonly [string, string];
export type Metodo = 'imprudente' | 'prudente' | 'iterada';

const vecinosDe = (grafo: Grafo, nombre: string): Set<string> =>
  grafo.get(nombre) ?? new Set();

// region: prudente
/** Lo que propuso Briggs: fundidos, tienen menos de k vecinos difíciles. */
export function esSeguro(
  grafo: Grafo,
  k: number,
  [a, b]: Copia,
): boolean {
  const juntos = vecinosDe(grafo, a).union(vecinosDe(grafo, b));
  const dificiles = [...juntos].filter((vecino) => {
    const suyos = vecinosDe(grafo, vecino);
    const pierde = suyos.has(a) && suyos.has(b) ? 1 : 0;
    return suyos.size - pierde >= k;
  });
  return dificiles.length < k;
}
// endregion

/** Mete `b` dentro de `a`. */
function funde(grafo: Grafo, [a, b]: Copia): void {
  for (const vecino of vecinosDe(grafo, b)) {
    vecinosDe(grafo, vecino).delete(b);
    vecinosDe(grafo, vecino).add(a);
    vecinosDe(grafo, a).add(vecino);
  }
  grafo.delete(b);
}
function quita(grafo: Grafo, nombre: string): void {
  for (const vecino of vecinosDe(grafo, nombre))
    vecinosDe(grafo, vecino).delete(nombre);
  grafo.delete(nombre);
}
export const copiaDe = (grafo: Grafo): Grafo =>
  new Map([...grafo].map(([nombre, suyos]) => [nombre, new Set(suyos)]));

export type Resultado = {
  pasos: string[];
  sitios: Map<string, number | 'pila'>;
};

export function reparte(
  original: Grafo,
  copias: readonly Copia[],
  k: number,
  metodo: Metodo,
): Resultado {
  const entero = copiaDe(original); // se funde, pero no se quita nada
  const grafo = copiaDe(original); // se va vaciando
  const pasos: string[] = [];
  const apartados: Apartado[] = [];
  const quien = new Map([...original.keys()].map((n) => [n, n]));
  let quedan = [...copias];
  const saca = (nombre: string, dudoso: boolean): void => {
    pasos.push(
      `fuera ${nombre}${dudoso ? ', con demasiados vecinos' : ''}`,
    );
    apartados.push({ nombre, dudoso });
    quita(grafo, nombre);
  };
  /** Funde la primera copia que se pueda. */
  const intenta = (): boolean => {
    quedan = quedan
      .map(([a, b]) => [quien.get(a) ?? a, quien.get(b) ?? b] as const)
      .filter(([a, b]) => a !== b && grafo.has(a) && grafo.has(b))
      .filter(([a, b]) => !vecinosDe(grafo, a).has(b));
    const copia = quedan.find(
      (una) => metodo === 'imprudente' || esSeguro(grafo, k, una),
    );
    if (copia === undefined) return false;
    const [a, b] = copia;
    pasos.push(`${a} y ${b} son uno`);
    funde(grafo, copia);
    funde(entero, copia);
    for (const [nombre, suyo] of quien)
      if (suyo === b) quien.set(nombre, a);
    return true;
  };
  if (metodo !== 'iterada') {
    while (intenta());
    quedan = [];
  }
  // region: iterada
  while (grafo.size > 0) {
    const faciles = [...grafo.keys()].filter(
      (nombre) => vecinosDe(grafo, nombre).size < k,
    );
    const deCopia = new Set(quedan.flat());
    const suelto = faciles.find((nombre) => !deCopia.has(nombre));
    if (suelto !== undefined) saca(suelto, false);
    else if (intenta()) continue;
    else if (faciles[0] !== undefined) {
      const [cede] = faciles;
      quedan = quedan.filter((copia) => !copia.includes(cede));
    } else saca([...grafo.keys()][0] ?? '', true);
  }
  // endregion
  const colores = elige(entero, k, apartados);
  const sitios = new Map(
    [...quien].map(
      ([n, suyo]) => [n, colores.get(suyo) ?? 'pila'] as const,
    ),
  );
  return { pasos, sitios };
}
