/**
 * Dónde mira el compilador para saber qué es `avisar`. Primero de dentro afuera, hasta el primer sitio en el que esté. Y si lo
 * que ha encontrado no lo impide, también donde se declaró el tipo del argumento.
 */

/** Los de la primera búsqueda, de dentro afuera. */
export const DE_DENTRO_AFUERA = ['bloque', 'clase', 'base', 'espacio', 'global'] as const;
/** Los que añade el argumento, si su tipo es `geo::Punto` o está hecho con él. */
export const POR_EL_ARGUMENTO = ['tipo', 'amiga'] as const;
export const LUGARES = [...DE_DENTRO_AFUERA, ...POR_EL_ARGUMENTO] as const;
export type Lugar = (typeof LUGARES)[number];

/** Lo que se llama `avisar` en un sitio. */
export type Que = 'nada' | 'funcion' | 'variable';
export type Argumento = 'punto' | 'puntero' | 'vector' | 'entero';
/** `avisar(p)`, `(avisar)(p)` o `::avisar(p)`. */
export type Llamada = 'suelta' | 'parentesis' | 'global';

export interface Programa {
  readonly hay: Readonly<Record<Lugar, Que>>;
  readonly argumento: Argumento;
  readonly llamada: Llamada;
}

export const VACIO: Programa['hay'] = {
  bloque: 'nada',
  clase: 'nada',
  base: 'nada',
  espacio: 'nada',
  global: 'nada',
  tipo: 'nada',
  amiga: 'nada',
};

/** Por qué no se busca por el argumento. */
export type Cierre = 'metodo' | 'del-bloque' | 'no-es-funcion' | 'parentesis' | 'apellido';

export type Paso =
  | { readonly tipo: 'mirar'; readonly lugar: Lugar; readonly hay: Que }
  /** Entre las dos búsquedas: `null` si se hace también la segunda. */
  | { readonly tipo: 'barrera'; readonly cierra: Cierre | null };

function porQueSeCierra({ hay, llamada }: Programa, donde: Lugar | undefined): Cierre | null {
  if (llamada === 'global') return 'apellido';
  if (llamada === 'parentesis') return 'parentesis';
  if (donde === undefined) return null;
  if (donde === 'clase' || donde === 'base') return 'metodo';
  if (hay[donde] === 'variable') return 'no-es-funcion';
  return donde === 'bloque' ? 'del-bloque' : null;
}

export function buscar(programa: Programa): readonly Paso[] {
  const { hay, argumento, llamada } = programa;
  const seMira: readonly Lugar[] = llamada === 'global' ? ['global'] : DE_DENTRO_AFUERA;
  const donde = seMira.find((lugar) => hay[lugar] !== 'nada');
  const vistos = donde === undefined ? seMira : seMira.slice(0, seMira.indexOf(donde) + 1);
  const cierra = porQueSeCierra(programa, donde);
  const suyos = cierra !== null || argumento === 'entero' ? [] : POR_EL_ARGUMENTO;
  const mirar = (lugar: Lugar): Paso => ({ tipo: 'mirar', lugar, hay: hay[lugar] });
  return [...vistos.map(mirar), { tipo: 'barrera', cierra }, ...suyos.map(mirar)];
}

/** Los sitios de los que sale algo, en el orden en que se encuentran. */
export const encontradas = (programa: Programa): readonly Lugar[] =>
  buscar(programa).flatMap((paso) => (paso.tipo === 'mirar' && paso.hay !== 'nada' ? [paso.lugar] : []));
