import { crearCache } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { EstadoDeCache } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { cacheDe, MATRICES, matrizDe, MULTIPLICACIONES } from './producto.ts';
import type { Cabida, Matriz, Tesela } from './producto.ts';

export interface Configuracion {
  readonly tesela: Tesela;
  readonly cabida: Cabida;
}

export type PorMatriz = Readonly<Record<Matriz, number>>;

export interface Estado extends Configuracion {
  readonly hechas: number;
  readonly traidas: PorMatriz;
  readonly cache: EstadoDeCache;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'partir'; readonly tesela: Tesela }
  | { readonly tipo: 'agrandar'; readonly cabida: Cabida };

export const NADA: PorMatriz = { a: 0, b: 0, c: 0 };

export const partida = ({ tesela, cabida }: Configuracion): Estado => ({
  tesela,
  cabida,
  hechas: 0,
  traidas: NADA,
  cache: crearCache(cacheDe(cabida)),
});

export const quedan = ({ hechas }: Estado): number => MULTIPLICACIONES - hechas;

export const total = ({ a, b, c }: PorMatriz): number => a + b + c;

/** Cuántas líneas de cada matriz hay ahora en la caché. */
export function dentro({ cache }: Estado): PorMatriz {
  const suyas = cache.niveles[0].conjuntos
    .flatMap(({ vias }) => vias)
    .flatMap((via) => (via === null ? [] : [matrizDe(via.etiqueta)]));
  const [a = 0, b = 0, c = 0] = MATRICES.map((cual) => suyas.filter((una) => una === cual).length);
  return { a, b, c };
}
