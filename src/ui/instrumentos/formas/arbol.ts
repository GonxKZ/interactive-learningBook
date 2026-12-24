/** Dónde va cada nodo de un árbol, de las dos maneras en que se dibuja: de pie y, si no cabe a lo ancho, tendido. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Marca } from './comun.ts';

export interface NodoDeArbol {
  readonly id: IdPieza;
  readonly texto: string;
  readonly marca?: Marca | undefined;
  /** Lo que dice la rama que llega a él: «0», «sí», «< 8». */
  readonly rama?: string | undefined;
  readonly hijos?: readonly NodoDeArbol[];
}

export interface NodoColocado {
  readonly nodo: NodoDeArbol;
  readonly padre: NodoColocado | null;
  /** De pie: entre 0 y 1, a lo ancho. Las hojas van a la misma distancia y cada padre, en medio de sus hijos. */
  readonly x: number;
  /** Cuántos tiene por encima. Tendido, es su sangría. */
  readonly nivel: number;
  /** Tendido: su renglón, con cada padre justo encima de los suyos. */
  readonly renglon: number;
}

export interface ArbolColocado {
  readonly nodos: readonly NodoColocado[];
  readonly hojas: number;
  readonly plantas: number;
}

export function colocarArbol(raices: readonly NodoDeArbol[]): ArbolColocado {
  const enX = new Map<NodoDeArbol, number>();
  let hojas = 0;
  const medir = (nodo: NodoDeArbol): number => {
    const suyas = (nodo.hijos ?? []).map(medir);
    const x = suyas.length === 0 ? hojas++ + 0.5 : (Math.min(...suyas) + Math.max(...suyas)) / 2;
    enX.set(nodo, x);
    return x;
  };
  raices.forEach(medir);
  const nodos: NodoColocado[] = [];
  const poner = (nodo: NodoDeArbol, padre: NodoColocado | null): void => {
    const suyo: NodoColocado = {
      nodo,
      padre,
      x: (enX.get(nodo) ?? 0) / Math.max(1, hojas),
      nivel: padre === null ? 0 : padre.nivel + 1,
      renglon: nodos.length,
    };
    nodos.push(suyo);
    for (const hijo of nodo.hijos ?? []) poner(hijo, suyo);
  };
  for (const raiz of raices) poner(raiz, null);
  return { nodos, hojas, plantas: Math.max(0, ...nodos.map(({ nivel }) => nivel + 1)) };
}
