/**
 * Una declaración de struct, unión o clase tal como la escribiría alguien en C o en C++, en datos planos.
 * Con ella se calcula la disposición (`disposicion.ts`), se escribe el código (`codigo.ts`) y se
 * comprueba que es una declaración que este modelo sabe representar (`problemasDe`).
 */

export type Lenguaje = 'c' | 'c++';

export interface Miembro {
  /** Nombre en C. En un campo de bits sin nombre (`anonimo`) no se escribe, pero lo identifica igual. */
  readonly nombre: string;
  /** Un escalar de `tipos.ts` o uno de los agregados definidos antes. */
  readonly tipo: string;
  /** Si es un array: cuántos elementos tiene. */
  readonly cuantos?: number;
  /** `tipo nombre[]`: el miembro de array flexible, siempre el último de una struct de C. */
  readonly flexible?: true;
  /** Si es un campo de bits: cuántos bits ocupa. */
  readonly bits?: number;
  /** Campo de bits sin nombre: `int : 3;`. */
  readonly anonimo?: true;
  /** `alignas(N)`: alineación mínima que se le exige, en bytes. */
  readonly alinear?: number;
  /** `[[no_unique_address]]` en C++: puede compartir bytes con otros miembros. */
  readonly solapable?: true;
}

export interface Agregado {
  /** Nombre del tipo: `Particula`. */
  readonly nombre: string;
  readonly clase: 'struct' | 'union';
  /** Clases base, en el orden en que se declaran (solo en C++). */
  readonly bases?: readonly string[];
  readonly miembros: readonly Miembro[];
  /** `__attribute__((packed))`. */
  readonly empaquetado?: true;
  /** `__attribute__((aligned(N)))` en C, `alignas(N)` delante del nombre en C++. */
  readonly alinear?: number;
}

export const esCampoDeBits = (miembro: Miembro): boolean => miembro.bits !== undefined;
