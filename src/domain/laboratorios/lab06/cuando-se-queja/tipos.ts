/** Los datos de la mesa: qué pide la función a `T` y con qué se usa. */

/** Lo que la función hace con sus argumentos. */
export type Operacion = 'comparar' | 'mostrar';

/** Lo que la función dice que necesita. Puede callarse algo que usa. */
export const PETICIONES = ['nada', 'comparar', 'mostrar', 'las-dos'] as const;
export type Peticion = (typeof PETICIONES)[number];

export const TIPOS = ['moneda', 'sello', 'carta', 'punto'] as const;
export type NombreDeTipo = (typeof TIPOS)[number];

export const LENGUAJES = ['cpp', 'conceptos', 'rust', 'java', 'typescript', 'python'] as const;
export type Lenguaje = (typeof LENGUAJES)[number];

export interface Configuracion {
  readonly pide: Peticion;
  /** El tipo con el que se usa. */
  readonly tipo: NombreDeTipo;
  /** Si los dos argumentos empatan. Solo entonces se llega a la línea que muestra. */
  readonly empatan: boolean;
}

export const pedidas = (pide: Peticion): readonly Operacion[] =>
  pide === 'nada' ? [] : pide === 'las-dos' ? ['comparar', 'mostrar'] : [pide];
