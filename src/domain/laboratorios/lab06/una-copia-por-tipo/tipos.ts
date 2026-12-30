/** Los datos de la mesa: qué compiladores se comparan y con qué tipos se usa `maximo`. */

/** Los que tienen los tres lenguajes, con el nombre que les da Java. */
export const TIPOS = ['byte', 'short', 'int', 'long', 'float', 'double', 'texto'] as const;
export type Tipo = (typeof TIPOS)[number];

export const COMPILADORES = ['cpp', 'rust', 'java'] as const;
export type Compilador = (typeof COMPILADORES)[number];

/** Una llamada a `maximo` escrita en un archivo. Los archivos se cuentan desde uno. */
export interface Uso {
  readonly archivo: number;
  readonly tipo: Tipo;
}

export interface Configuracion {
  readonly compiladores: readonly [Compilador, ...Compilador[]];
  /** En el orden en que se compilan. */
  readonly usos: readonly Uso[];
}
