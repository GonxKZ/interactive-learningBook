/** Las etapas que enseña el taller, en el orden en que se recorren. */
export const HOJAS = ['fichas', 'arbol', 'pila', 'llvm', 'intermedio', 'procesador', 'navegador'] as const;
export type NombreDeHoja = (typeof HOJAS)[number];
