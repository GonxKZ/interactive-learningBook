/** Cómo escribe el libro los números y los tamaños que calculan los instrumentos de discos. */

const ESPACIO_FINO = '\u202F';

/** Con la norma de la RAE: cuatro cifras juntas; a partir de cinco, grupos de tres. */
export function enTexto(numero: number): string {
  const cifras = String(numero);
  return cifras.length < 5 ? cifras : cifras.replace(/\B(?=(?:\d{3})+$)/gu, ESPACIO_FINO);
}

export function cuenta(cantidad: number, uno: string, varios: string): string {
  return `${enTexto(cantidad)} ${cantidad === 1 ? uno : varios}`;
}

const MULTIPLOS = ['TiB', 'GiB', 'MiB', 'KiB'] as const;

/** Un tamaño en el múltiplo más grande que lo dice sin decimales: 4096 son 4 KiB y 1536, 1536 bytes. */
export function tamano(bytes: number): string {
  for (const [indice, nombre] of MULTIPLOS.entries()) {
    const unidad = 1024 ** (MULTIPLOS.length - indice);
    if (bytes >= unidad && bytes % unidad === 0) return `${enTexto(bytes / unidad)} ${nombre}`;
  }
  return cuenta(bytes, 'byte', 'bytes');
}
