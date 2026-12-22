/**
 * El `float` de C (binario32 de IEEE 754) visto desde TypeScript, que solo tiene `double`.
 *
 * `Math.fround` redondea un `double` al `float` más cercano. Hacer cada suma, resta, producto o raíz
 * en `double` y redondear después da el mismo resultado que hacerla en `float`, porque los 53 bits de
 * precisión de uno llegan a 2·24 + 2, dos más que el doble de los 24 del otro. Hay que redondear después
 * de cada operación: con dos seguidas ya no se cumple.
 */
export const f32 = Math.fround;

const VISTA = new DataView(new ArrayBuffer(4));

/** Los 32 bits de un `float`, como entero sin signo. */
export function bitsDeFloat(valor: number): number {
  VISTA.setFloat32(0, valor);
  return VISTA.getUint32(0);
}

/** Los 32 bits de un `float` en ocho cifras hexadecimales minúsculas. */
export function hexDeFloat(valor: number): string {
  return bitsDeFloat(valor).toString(16).padStart(8, '0');
}

/** Los tres campos en que se reparten los 32 bits de un `float`. */
export interface CamposDeFloat {
  /** 1 bit: 1 si es negativo. */
  readonly signo: number;
  /** 8 bits: el exponente más 127. */
  readonly exponente: number;
  /** 23 bits: lo que sigue a la coma. El 1 de delante no se guarda. */
  readonly fraccion: number;
}

export function camposDeFloat(valor: number): CamposDeFloat {
  const bits = bitsDeFloat(valor);
  return { signo: bits >>> 31, exponente: (bits >>> 23) & 0xff, fraccion: bits & 0x7f_ffff };
}

/** El `float` que resulta de cambiar un solo bit. El 0 es el último de la fracción y el 31, el signo. */
export function cambiarBit(valor: number, bit: number): number {
  const bits = bitsDeFloat(valor);
  VISTA.setUint32(0, (bits ^ (1 << bit)) >>> 0);
  return VISTA.getFloat32(0);
}
