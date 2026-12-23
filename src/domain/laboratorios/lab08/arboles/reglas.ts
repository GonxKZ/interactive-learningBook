/** Lo que tiene que cumplir cada estructura entre una operación y la siguiente. */
import { trozoDe } from '../comun/asignador.ts';
import {
  CAMPO,
  CLAVE,
  NADA,
  NEGRO,
  NODO,
  ROJO,
  bytesPorNodo,
  clavesDe,
  clavesPorNodo,
  minimoPorNodo,
  mirar,
  nodoB,
  nodoRojinegro,
} from './modelo.ts';
import type { EstadoDelArbol } from './modelo.ts';

/** Las claves salen de menor a mayor, sin repetir, y son tantas como dice la cuenta. */
export function salenEnOrden(estado: EstadoDelArbol): boolean {
  const claves = clavesDe(estado);
  return (
    claves.length === estado.cabecera.n &&
    claves.every((clave, orden) => orden === 0 || (claves[orden - 1] ?? clave) < clave)
  );
}

/** Los negros que hay de un nodo hacia abajo, o `null` si dos caminos no tienen los mismos o hay dos rojos seguidos. */
function alturaNegra({ memoria }: EstadoDelArbol, raiz: number): number | null {
  const bajo = (nodo: number, padre: number): number | null => {
    if (nodo === NADA) return 0;
    const { color, padre: suyo, izquierda, derecha } = nodoRojinegro(memoria, nodo);
    if (suyo !== padre) return null;
    if (color === ROJO && padre !== NADA && mirar(memoria, padre + CAMPO.color) === ROJO) return null;
    const una = bajo(izquierda, nodo);
    const otra = bajo(derecha, nodo);
    return una === null || una !== otra ? null : una + color;
  };
  return bajo(raiz, NADA);
}

export function cumpleLasReglasDelColor(estado: EstadoDelArbol): boolean {
  const { forma, memoria, cabecera } = estado;
  if (forma.estrategia !== 'rojinegro' || cabecera.raiz === NADA) return true;
  return mirar(memoria, cabecera.raiz + CAMPO.color) === NEGRO && alturaNegra(estado, cabecera.raiz) !== null;
}

/** Todas las hojas a la misma altura, y ningún nodo con menos claves de las debidas, salvo la raíz. */
export function estaBienLleno({ forma, memoria, cabecera: { raiz } }: EstadoDelArbol): boolean {
  if (forma.estrategia !== 'b' || raiz === NADA) return true;
  const alturas = new Set<number>();
  const bajo = (nodo: number, altura: number): boolean => {
    const { claves, hijos, hoja } = nodoB(forma, memoria, nodo);
    if (hoja) alturas.add(altura);
    const minimo = nodo === raiz ? 1 : minimoPorNodo(forma);
    return (
      claves.length >= minimo &&
      claves.length <= clavesPorNodo(forma) &&
      hijos.every((hijo) => bajo(hijo, altura + 1))
    );
  };
  return bajo(raiz, 0) && alturas.size === 1;
}

/** Los trozos de memoria en uso, como parejas de principio y fin. */
function trozos({ forma, memoria, cabecera }: EstadoDelArbol): readonly (readonly [number, number])[] {
  const { raiz, capacidad } = cabecera;
  if (raiz === NADA) return [];
  switch (forma.estrategia) {
    case 'ordenado':
      return [[raiz, raiz + capacidad * CLAVE]];
    case 'rojinegro': {
      const bajo = (nodo: number): readonly (readonly [number, number])[] => {
        if (nodo === NADA) return [];
        const { izquierda, derecha } = nodoRojinegro(memoria, nodo);
        return [[nodo, nodo + trozoDe(NODO)], ...bajo(izquierda), ...bajo(derecha)];
      };
      return bajo(raiz);
    }
    case 'b': {
      const bajo = (nodo: number): readonly (readonly [number, number])[] => [
        [nodo, nodo + bytesPorNodo(forma)],
        ...nodoB(forma, memoria, nodo).hijos.flatMap(bajo),
      ];
      return bajo(raiz);
    }
  }
}

export function nadiePisaANadie(estado: EstadoDelArbol): boolean {
  const ordenados = [...trozos(estado)].sort(([uno], [otro]) => uno - otro);
  return ordenados.every(([desde], orden) => {
    const anterior = ordenados[orden - 1];
    return anterior === undefined || anterior[1] <= desde;
  });
}
