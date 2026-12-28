/** Con cuánta fuerza atrae cada ficha, y debajo de cuál cuelga cada nodo. */
import type { NodoPlano, SucesoDeLectura, VistaDeLectura } from '#dominio/lenguaje-l/index.ts';

/** La fuerza de cada operador, por el lugar de su ficha. Sale de lo que hizo el analizador, y no de la tabla. */
export function fuerzasDe(guion: readonly SucesoDeLectura[]): ReadonlyMap<number, number> {
  const fuerzas = new Map<number, number>();
  for (const [i, suceso] of guion.entries()) {
    if (suceso.tipo === 'compara') fuerzas.set(suceso.ficha, suceso.fuerza);
    // Con el que va delante de su operando no se compara. Lo que atrae es lo que le pide a él.
    const luego = guion[i + 1];
    const pide = suceso.tipo === 'toma' && luego?.tipo === 'abre' ? (luego.minimo ?? 0) : 0;
    if (pide > 0 && !fuerzas.has(suceso.ficha)) fuerzas.set(suceso.ficha, pide);
  }
  return fuerzas;
}

export interface Colgado {
  readonly nodo: NodoPlano;
  /** El lugar de su ficha. */
  readonly columna: number;
  /** Cuántos nodos tiene debajo, por el camino más largo. */
  readonly renglon: number;
}

/** Los nodos cuya ficha está detrás de su primer hijo, y qué pone en ella. En una operación pone su operador. */
const DETRAS: Partial<Record<NodoPlano['clase'], string>> = { campo: '.', llamada: '(', con: 'con' };
const detrasDelPrimero = ({ clase, rotulo }: NodoPlano): string | null =>
  clase === 'binaria' ? rotulo : (DETRAS[clase] ?? null);

/** Cada nodo, debajo de la ficha que lo nombra: el operador, el nombre o el número. */
export function colgar(
  texto: string,
  fichas: VistaDeLectura['fichas'],
  nodos: readonly NodoPlano[],
): readonly Colgado[] {
  const colgados = new Map<number, Colgado>();
  // Los hijos van antes que su padre.
  for (const nodo of nodos) {
    const hijos = nodo.hijos.flatMap(({ nodo: cual }) => colgados.get(cual) ?? []);
    const busca = detrasDelPrimero(nodo);
    const desde = busca === null ? nodo.tramo.inicio : (hijos[0]?.nodo.tramo.fin ?? nodo.tramo.inicio);
    const columna = fichas.findIndex(
      ({ tramo: { inicio, fin } }) =>
        inicio.indice >= desde.indice && (busca === null || texto.slice(inicio.indice, fin.indice) === busca),
    );
    colgados.set(nodo.id, {
      nodo,
      columna,
      renglon: hijos.length === 0 ? 0 : 1 + Math.max(...hijos.map(({ renglon }) => renglon)),
    });
  }
  return [...colgados.values()];
}
