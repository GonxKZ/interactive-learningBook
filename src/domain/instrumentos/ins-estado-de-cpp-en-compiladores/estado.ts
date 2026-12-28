/** Una versión de cada compilador, y lo que ha llegado con la última que se ha subido. */

export const COMPILADORES = ['gcc', 'clang'] as const;
export type Compilador = (typeof COMPILADORES)[number];

/** Las que salen en las tablas para estas veintiuna, y una anterior a todas. */
export const VERSIONES: Readonly<Record<Compilador, { readonly primera: number; readonly ultima: number }>> =
  {
    gcc: { primera: 13, ultima: 17 },
    clang: { primera: 16, ultima: 24 },
  };

export interface Configuracion {
  readonly gcc: number;
  readonly clang: number;
  /** Con uno solo se ve lo que tiene él. Con los dos, también lo que tienen los dos. */
  readonly sube: Compilador | 'los-dos';
}

export interface Estado extends Configuracion {
  /** Las que han llegado con la última subida. */
  readonly llegan: readonly string[];
}

export interface Accion {
  readonly tipo: 'subir';
  readonly cual: Compilador;
}

export type Suceso =
  | {
      readonly tipo: 'subida';
      readonly cual: Compilador;
      readonly version: number;
      readonly llegan: readonly string[];
      /** De esas, las que llegan a medias y las que estaban a medias y ya no. */
      readonly aMedias: readonly string[];
      readonly completan: readonly string[];
      /** Las que tiene ya. */
      readonly tiene: number;
      /** Las que tienen los dos, y si han aumentado. `null` si solo se mira uno. */
      readonly comunes: { readonly cuantas: number; readonly mas: boolean } | null;
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };
