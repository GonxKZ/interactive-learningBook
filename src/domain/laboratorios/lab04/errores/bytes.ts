/**
 * Memoria hecha de bytes sueltos, con los enteros en little-endian: el byte menos significativo, en la
 * dirección más baja. Los valores llegan a 2⁵³, de sobra para lo que escribe esta mesa.
 */
export type Bytes = readonly number[];

export const ceros = (cuantos: number): Bytes => Array.from({ length: cuantos }, () => 0);

export const leerEntero = (memoria: Bytes, desde: number, bytes: number): number =>
  memoria.slice(desde, desde + bytes).reduceRight((valor, byte) => valor * 256 + byte, 0);

/** Los `bytes` más bajos de un entero, del menos al más significativo. */
export function trocear(valor: number, bytes: number): Bytes {
  let queda = valor;
  return Array.from({ length: bytes }, () => {
    const byte = queda % 256;
    queda = Math.floor(queda / 256);
    return byte;
  });
}

export const ponerBytes = (memoria: Bytes, desde: number, nuevos: Bytes): Bytes =>
  memoria.toSpliced(desde, nuevos.length, ...nuevos);

/** Los bytes de un texto ASCII y el cero con el que acaba en C. */
export const bytesDeTexto = (texto: string): Bytes => [
  ...Array.from({ length: texto.length }, (_, lugar) => texto.charCodeAt(lugar)),
  0,
];
