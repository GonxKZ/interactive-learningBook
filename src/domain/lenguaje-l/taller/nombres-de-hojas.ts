/** Las etapas que enseña el taller, en el orden en que se recorren. */
export const HOJAS = ['fichas', 'arbol', 'pila', 'llvm', 'intermedio', 'procesador', 'navegador'] as const;
export type NombreDeHoja = (typeof HOJAS)[number];

/** Las que dejan instrucciones. Son largas, y se abren de una en una. */
export type EtapaDeCodigo = Exclude<NombreDeHoja, 'fichas' | 'arbol'>;
export const esDeCodigo = (cual: NombreDeHoja): cual is EtapaDeCodigo =>
  cual !== 'fichas' && cual !== 'arbol';
