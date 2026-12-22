/** Los datos de la mesa: qué listas se comparan y con qué números. */
import type { TipoDeValor } from '../comun/opcion.ts';

/** Cómo guarda los números cada lista. */
export type Lista =
  /** `void **`, con cada entero en su propio trozo de `malloc`. */
  | { readonly lenguaje: 'c' }
  /** `std::vector<int>`. */
  | { readonly lenguaje: 'cpp' }
  /** `ArrayList<Integer>` o `int[]`. */
  | { readonly lenguaje: 'java'; readonly guarda: 'cajas' | 'valores' }
  /** `Vec<T>`. */
  | { readonly lenguaje: 'rust'; readonly tipo: TipoDeValor };

/** Un número, o ninguno. Solo un `Option` de Rust puede quedarse sin número. */
export type Numero = number | null;

/** Dos puestos de la lista, contados desde cero. */
export type Pareja = readonly [number, number];

export interface Configuracion {
  readonly listas: readonly [Lista, ...Lista[]];
  readonly numeros: readonly Numero[];
  /** Cuántos números suma cada paso. */
  readonly porPaso: number;
  /** Si los números sueltos se crearon en el orden de la lista o en otro. */
  readonly creados: 'en-orden' | 'desordenados';
  /** Parejas que se comparan con `==` al acabar la suma. */
  readonly parejas: readonly Pareja[];
}

/** Un byte de la memoria, o nulo si su valor no significa nada y puede ser cualquiera. */
export type Octeto = number | null;
