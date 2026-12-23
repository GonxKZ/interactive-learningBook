import type { Ancho } from '../ins-decodificador/x86-tipos.ts';

/** Las cuentas de la ALU de x86-64 y las banderas que dejan. */

export interface Banderas {
  readonly cf: boolean;
  readonly pf: boolean;
  readonly zf: boolean;
  readonly sf: boolean;
  readonly of: boolean;
}
export interface Cuenta {
  readonly resultado: bigint;
  readonly banderas: Banderas;
}

export const SIN_BANDERAS: Banderas = { cf: false, pf: false, zf: false, sf: false, of: false };

const bitAlto = (valor: bigint, ancho: Ancho): boolean => BigInt.asIntN(8 * ancho, valor) < 0n;
const recortar = (valor: bigint, ancho: Ancho): bigint => BigInt.asUintN(8 * ancho, valor);

/** PF mira solo el byte de menos peso. */
function parDeUnos(valor: bigint): boolean {
  const unos = (valor & 0xffn).toString(2).replaceAll('0', '').length;
  return unos % 2 === 0;
}

/** ZF, SF y PF salen del resultado. Las otras dos, de cómo se ha llegado a él. */
export const delResultado = (resultado: bigint, ancho: Ancho, cf: boolean, of: boolean): Banderas => ({
  cf,
  pf: parDeUnos(resultado),
  zf: resultado === 0n,
  sf: bitAlto(resultado, ancho),
  of,
});

export function sumar(a: bigint, b: bigint, llevaba: boolean, ancho: Ancho): Cuenta {
  const entera = a + b + (llevaba ? 1n : 0n);
  const resultado = recortar(entera, ancho);
  // Se desborda si los dos sumandos tienen el mismo signo y el resultado, el otro.
  const of = bitAlto((a ^ resultado) & (b ^ resultado), ancho);
  return { resultado, banderas: delResultado(resultado, ancho, entera !== resultado, of) };
}

export function restar(a: bigint, b: bigint, debia: boolean, ancho: Ancho): Cuenta {
  const entera = a - b - (debia ? 1n : 0n);
  const resultado = recortar(entera, ancho);
  // Se desborda si los signos eran distintos y el resultado no tiene el de `a`.
  const of = bitAlto((a ^ b) & (a ^ resultado), ancho);
  return { resultado, banderas: delResultado(resultado, ancho, entera < 0n, of) };
}

export const logica = (resultado: bigint, ancho: Ancho): Cuenta => ({
  resultado,
  banderas: delResultado(resultado, ancho, false, false),
});

/** Desplazar cero bits no toca las banderas. */
export function desplazar(
  como: 'shl' | 'shr' | 'sar',
  a: bigint,
  bits: bigint,
  ancho: Ancho,
  antes: Banderas,
): Cuenta {
  // El procesador solo mira los cinco bits de menos peso, o los seis si el operando es de 64.
  const cuantos = bits & (ancho === 8 ? 63n : 31n);
  if (cuantos === 0n) return { resultado: a, banderas: antes };
  if (como === 'shl') {
    const entera = a << cuantos;
    const resultado = recortar(entera, ancho);
    const cf = ((entera >> BigInt(8 * ancho)) & 1n) === 1n;
    return { resultado, banderas: delResultado(resultado, ancho, cf, bitAlto(resultado, ancho) !== cf) };
  }
  const conSigno = como === 'sar' ? BigInt.asIntN(8 * ancho, a) : a;
  const resultado = recortar(conSigno >> cuantos, ancho);
  const cf = ((conSigno >> (cuantos - 1n)) & 1n) === 1n;
  return { resultado, banderas: delResultado(resultado, ancho, cf, como === 'shr' && bitAlto(a, ancho)) };
}

/** Las dos mitades de un producto. CF y OF dicen si la de arriba hacía falta. */
export function multiplicar(
  a: bigint,
  b: bigint,
  conSigno: boolean,
  ancho: Ancho,
): { readonly alto: bigint; readonly bajo: bigint; readonly seSale: boolean } {
  const bits = 8 * ancho;
  const leer = (valor: bigint): bigint => (conSigno ? BigInt.asIntN(bits, valor) : valor);
  const entero = leer(a) * leer(b);
  const bajo = recortar(entero, ancho);
  return { alto: recortar(entero >> BigInt(bits), ancho), bajo, seSale: leer(bajo) !== entero };
}

/** `null` si no se puede: por dividir entre cero o porque el cociente no cabe. */
export function dividir(
  alto: bigint,
  bajo: bigint,
  entre: bigint,
  conSigno: boolean,
  ancho: Ancho,
): { readonly cociente: bigint; readonly resto: bigint } | null {
  if (entre === 0n) return null;
  const bits = 8 * ancho;
  const junto = (alto << BigInt(bits)) | bajo;
  const dividendo = conSigno ? BigInt.asIntN(2 * bits, junto) : junto;
  const divisor = conSigno ? BigInt.asIntN(bits, entre) : entre;
  const cociente = dividendo / divisor;
  const vuelto = conSigno ? BigInt.asIntN(bits, cociente) : recortar(cociente, ancho);
  if (vuelto !== cociente) return null;
  return { cociente: recortar(cociente, ancho), resto: recortar(dividendo % divisor, ancho) };
}

/** Si se cumple cada una de las dieciséis condiciones, en el orden de la codificación. */
export function seCumple(condicion: number, { cf, pf, zf, sf, of }: Banderas): boolean {
  const parejas = [of, cf, zf, cf || zf, sf, pf, sf !== of, zf || sf !== of];
  const directa = parejas[condicion >> 1] ?? false;
  return condicion % 2 === 0 ? directa : !directa;
}

/** `rol` y `ror`: los bits que salen por un lado entran por el otro. Solo cambian CF y OF. */
export function girar(
  como: 'rol' | 'ror',
  valor: bigint,
  cuantos: bigint,
  ancho: Ancho,
  antes: Banderas,
): Cuenta {
  const bits = BigInt(8 * ancho);
  const pedidos = cuantos & (ancho === 8 ? 63n : 31n);
  const entero = BigInt.asUintN(8 * ancho, valor);
  if (pedidos === 0n) return { resultado: entero, banderas: antes };
  const hacia = pedidos % bits;
  const aLaIzquierda = como === 'rol' ? hacia : (bits - hacia) % bits;
  const resultado = BigInt.asUintN(8 * ancho, (entero << aLaIzquierda) | (entero >> (bits - aLaIzquierda)));
  const elMasAlto = (resultado >> (bits - 1n)) & 1n;
  const otro = como === 'rol' ? resultado & 1n : (resultado >> (bits - 2n)) & 1n;
  return {
    resultado,
    banderas: { ...antes, cf: (como === 'rol' ? otro : elMasAlto) === 1n, of: elMasAlto !== otro },
  };
}
