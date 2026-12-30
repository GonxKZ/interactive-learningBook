/** Qué conversiones compilan entre punteros a puntero que solo se distinguen en sus `const`, y qué líneas admite cada tipo. */
import type { Lenguaje, Linea, Tipo } from './estado.ts';

export interface Candados {
  readonly letra: boolean;
  readonly medio: boolean;
}

export const CANDADOS: Readonly<Record<Tipo, Candados>> = {
  abierto: { letra: false, medio: false },
  medio: { letra: false, medio: true },
  letra: { letra: true, medio: false },
  cerrado: { letra: true, medio: true },
};

/** Con el `const` a la derecha de lo que cierra, como en el capítulo: `char const* const*`. */
export const escribir = (tipo: Tipo): string =>
  `char${CANDADOS[tipo].letra ? ' const' : ''}*${CANDADOS[tipo].medio ? ' const' : ''}*`;

export type Veredicto = 'si' | 'pierde-la-letra' | 'pierde-el-medio' | 'deja-un-hueco' | 'no-en-c';

/**
 * No se puede quitar ningún `const`. Si se añade el de la letra, el de en medio tiene que estar puesto en el destino. C
 * no deja añadir el de la letra de ninguna manera.
 */
export function veredicto(de: Tipo, a: Tipo, lenguaje: Lenguaje): Veredicto {
  const [habia, queda] = [CANDADOS[de], CANDADOS[a]];
  if (habia.letra && !queda.letra) return 'pierde-la-letra';
  if (habia.medio && !queda.medio) return 'pierde-el-medio';
  if (habia.letra === queda.letra) return 'si';
  if (!queda.medio) return 'deja-un-hueco';
  return lenguaje === 'c' ? 'no-en-c' : 'si';
}

export const compila = (cual: Veredicto): boolean => cual === 'si';

/** ¿Admite esa línea el tipo de `p` o el de `q`? La primera es la conversión, y se ejecuta siempre. */
export function seAdmite(linea: Linea, de: Tipo, a: Tipo): boolean {
  switch (linea) {
    case 'convertir':
      return true;
    case 'escribir-por-q':
      return !CANDADOS[a].letra;
    case 'mover-p':
      return !CANDADOS[a].medio;
    case 'escribir-por-p':
      return !CANDADOS[de].letra;
  }
}
