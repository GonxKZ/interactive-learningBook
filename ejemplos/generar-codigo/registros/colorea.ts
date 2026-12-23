// Colorear el grafo de interferencia con k registros.
import type { Grafo } from './vivos.ts';

export type Apartado = { nombre: string; dudoso: boolean };

/** A igualdad de lo demás se derrama lo que menos se usa y más estorba. */
export type Usos = Map<string, number>;

// region: simplifica
export function simplifica(
  grafo: Grafo,
  k: number,
  usos: Usos,
): Apartado[] {
  const quedan = new Set(grafo.keys());
  const vecinos = (nombre: string): number =>
    [...(grafo.get(nombre) ?? [])].filter((v) => quedan.has(v)).length;
  const precio = (nombre: string): number =>
    (usos.get(nombre) ?? 0) / vecinos(nombre);
  const apartados: Apartado[] = [];
  while (quedan.size > 0) {
    const facil = [...quedan].find((nombre) => vecinos(nombre) < k);
    const sale =
      facil ??
      [...quedan].reduce((a, b) => (precio(b) < precio(a) ? b : a));
    apartados.push({ nombre: sale, dudoso: facil === undefined });
    quedan.delete(sale);
  }
  return apartados;
}
// endregion

// region: elige
/** Los saca al revés y les da el primer color que no tenga un vecino. */
export function elige(
  grafo: Grafo,
  k: number,
  apartados: Apartado[],
): Map<string, number | 'pila'> {
  const colores = new Map<string, number | 'pila'>();
  for (const { nombre } of apartados.toReversed()) {
    const cogidos = [...(grafo.get(nombre) ?? [])].map((v) =>
      colores.get(v),
    );
    const libre = [...Array(k).keys()].find((c) => !cogidos.includes(c));
    colores.set(nombre, libre ?? 'pila');
  }
  return colores;
}
// endregion
