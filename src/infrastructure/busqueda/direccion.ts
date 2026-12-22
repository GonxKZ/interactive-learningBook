/** Dónde publica el sitio cada parte del índice de nombres. Lo saben quien la escribe y quien la pide. */
export const CARPETA_DEL_INDICE = 'buscar/';

/** `parte` se cuenta desde cero. */
export const nombreDeLaParte = (parte: number): string => `nombres-${parte + 1}.bin`;
