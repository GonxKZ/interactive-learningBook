/** Lo que se apunta de los datos que han pasado por una suma, y lo que se puede suponer con ello. */

export const CLASES = ['entero', 'decimal', 'texto'] as const;
export type Clase = (typeof CLASES)[number];

/** Los mismos escalones que usa V8, que los llama `None`, `SignedSmall`, `Number`, `String` y `Any`. */
export type Apunte = 'nada' | 'enteros' | 'números' | 'textos' | 'cualquiera';
export type Supuesto = Exclude<Apunte, 'nada'>;

const DE_UNA: Readonly<Record<Clase, Supuesto>> = {
  entero: 'enteros',
  decimal: 'números',
  texto: 'textos',
};

const CABEN: Readonly<Record<Apunte, readonly Clase[]>> = {
  nada: [],
  enteros: ['entero'],
  números: ['entero', 'decimal'],
  textos: ['texto'],
  cualquiera: CLASES,
};

/** Si un dato cabe en lo apuntado. */
export const cabe = (clase: Clase, apunte: Apunte): boolean => CABEN[apunte].includes(clase);

/** El apunte después de ver un dato más. Solo puede ensancharse. */
export function apuntar(apunte: Apunte, clase: Clase): Supuesto {
  if (apunte === 'nada') return DE_UNA[clase];
  if (cabe(clase, apunte)) return apunte;
  return cabe('texto', apunte) || clase === 'texto' ? 'cualquiera' : 'números';
}
