/** Un registro de 64 bits se guarda como 16 cifras hexadecimales: es un dato plano y no pierde bits. */
export const aHex = (valor: bigint): string => BigInt.asUintN(64, valor).toString(16).padStart(16, '0');
export const deHex = (cifras: string): bigint => BigInt(`0x${cifras}`);

/** Un número con el signo menos de verdad. */
export const conMenos = (valor: bigint): string => (valor < 0n ? `−${-valor}` : String(valor));
export const enDecimal = (valor: bigint): string => conMenos(BigInt.asIntN(64, valor));
/** «0x401000». */
export const comoDireccion = (valor: bigint | number): string => `0x${valor.toString(16)}`;

/** Un texto en los bytes de UTF-8, que es como lo guarda Linux. */
export const enUtf8 = (texto: string): readonly number[] =>
  Array.from(texto, (caracter) => caracter.codePointAt(0) ?? 0).flatMap((punto) => {
    if (punto < 0x80) return [punto];
    const deSeguimiento = (lugar: number): number => 0x80 | ((punto >> (6 * lugar)) & 0x3f);
    if (punto < 0x800) return [0xc0 | (punto >> 6), deSeguimiento(0)];
    if (punto < 0x1_0000) return [0xe0 | (punto >> 12), deSeguimiento(1), deSeguimiento(0)];
    return [0xf0 | (punto >> 18), deSeguimiento(2), deSeguimiento(1), deSeguimiento(0)];
  });
