import { construir, siguienteEn, UNIVERSO } from './arbol.ts';
import type { Arbol, Visita } from './arbol.ts';

/** El mismo conjunto, en un árbol o en un array con una casilla por número. */
export type Forma = 'arbol' | 'array';

export interface Configuracion {
  readonly forma: Forma;
  readonly numeros: readonly number[];
  /** Se busca el siguiente de este. */
  readonly x: number;
}

export type Mirada =
  | { readonly en: 'arbol'; readonly visita: Visita }
  | { readonly en: 'array'; readonly casilla: number; readonly esta: boolean };

export interface Estado {
  readonly forma: Forma;
  readonly numeros: readonly number[];
  readonly x: number;
  readonly miradas: readonly Mirada[];
  readonly hechas: number;
  readonly sale: number | null;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'buscar'; readonly x: number }
  | { readonly tipo: 'meter'; readonly x: number }
  | { readonly tipo: 'sacar'; readonly x: number };

export const NUMEROS: readonly number[] = Array.from({ length: UNIVERSO }, (_, x) => x);

export const arbolDe = ({ numeros }: Pick<Estado, 'numeros'>): Arbol | null => construir(numeros);

export function partida({ forma, numeros, x }: Configuracion): Estado {
  const enOrden = [...new Set(numeros)].sort((uno, otro) => uno - otro);
  const comun = { forma, numeros: enOrden, x, hechas: 0 };
  if (forma === 'arbol') {
    const { sale, visitas } = siguienteEn(construir(enOrden), x);
    return { ...comun, sale, miradas: visitas.map((visita) => ({ en: 'arbol', visita })) };
  }
  const sale = enOrden.find((numero) => numero > x) ?? null;
  return {
    ...comun,
    sale,
    miradas: NUMEROS.slice(x + 1, (sale ?? UNIVERSO) + 1).map((casilla) => ({
      en: 'array',
      casilla,
      esta: casilla === sale,
    })),
  };
}

export const acabada = ({ miradas, hechas }: Estado): boolean => hechas >= miradas.length;
