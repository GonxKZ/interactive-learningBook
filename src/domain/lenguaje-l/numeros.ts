/** Un número entero como manda la ortografía: desde cinco cifras, de tres en tres con un espacio fino. */
export const numeroEscrito = (numero: number): string =>
  Math.abs(numero) < 10_000 ? String(numero) : String(numero).replace(/\B(?=(?:\d{3})+$)/gu, '\u202F');
