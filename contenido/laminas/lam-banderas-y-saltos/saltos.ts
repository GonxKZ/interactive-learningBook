/**
 * La resta columna a columna, las cuatro banderas que deja y lo que le pide a cada una cada salto. Y la «y» de `test`, que
 * deja las mismas banderas sin restar.
 *
 * El resultado y las banderas los calcula la ALU de `ins-paso-a-paso`, que está comprobada contra un procesador. Las
 * deudas y las condiciones se calculan aquí, y la prueba de la lámina las compara con ella en las 65 536 parejas de bytes.
 */
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import { logica, restar } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';
import type { Banderas } from '#dominio/instrumentos/ins-paso-a-paso/cuentas.ts';

/** De izquierda a derecha, como salen de la resta: así ningún hilo cruza a otro. */
export const BANDERAS = ['cf', 'of', 'sf', 'zf'] as const;
export type Bandera = (typeof BANDERAS)[number];
export type Bit = 0 | 1;
export type Valores = Readonly<Record<Bandera, Bit>>;

/** Los bytes de los números que se comparan: `cmpb`, un registro `w` de AArch64 y uno de RISC-V. */
const ANCHO = { 'x86-64': 1, aarch64: 4, riscv64: 8 } as const satisfies Readonly<Record<Isa, number>>;
export const COLUMNAS = 8;

const deBit = (vale: boolean): Bit => (vale ? 1 : 0);
/** El bit de una columna, contando desde la derecha. De los registros anchos solo se ven las ocho últimas. */
export const bitDe = (numero: number, columna: number): Bit => deBit(((numero >> columna) & 1) === 1);

/**
 * Lo que ya debe cada columna cuando le toca restar. La de la derecha no debe nada. La última casilla no es de ninguna
 * columna: es lo que pide la octava cuando a su izquierda ya no hay nadie.
 */
export function deudas(a: number, b: number): readonly Bit[] {
  const suyas: Bit[] = [0];
  for (let columna = 0; columna < COLUMNAS; columna += 1)
    suyas.push(deBit(bitDe(a, columna) - bitDe(b, columna) - (suyas[columna] ?? 0) < 0));
  return suyas;
}

/** AArch64 llama C a lo contrario que x86-64: vale 1 si no se debe nada. */
const enValores = ({ cf, of, sf, zf }: Banderas, isa: Isa): Valores => ({
  cf: deBit(cf !== (isa === 'aarch64')),
  of: deBit(of),
  sf: deBit(sf),
  zf: deBit(zf),
});
export function resta(
  isa: Isa,
  a: number,
  b: number,
): { readonly resultado: number; readonly banderas: Valores } {
  const ancho = ANCHO[isa];
  const enBits = (numero: number): bigint => BigInt.asUintN(8 * ancho, BigInt(numero));
  const { resultado, banderas } = restar(enBits(a), enBits(b), false, ancho);
  return { resultado: Number(BigInt.asIntN(8 * ancho, resultado)), banderas: enValores(banderas, isa) };
}
/** Lo que deja `testb`, que hace la «y» de cada pareja de bits: ahí nadie pide nada, y CF y OF son siempre 0. */
export function conjuncion(a: number, b: number): { readonly resultado: number; readonly banderas: Valores } {
  const { resultado, banderas } = logica(BigInt.asUintN(COLUMNAS, BigInt(a & b)), 1);
  return {
    resultado: Number(BigInt.asIntN(COLUMNAS, resultado)),
    banderas: enValores(banderas, 'x86-64'),
  };
}
/** Las que deja `xorl %eax, %eax`, que siempre da cero. */
export const TRAS_XOR = enValores(logica(0n, 4).banderas, 'x86-64');

/** Lo que valen unos bits, leídos con signo o sin él. */
const leido = (isa: Isa, numero: number, conSigno: boolean): bigint => {
  const [bits, entero] = [8 * ANCHO[isa], BigInt(numero)];
  return conSigno ? BigInt.asIntN(bits, entero) : BigInt.asUintN(bits, entero);
};
/** Un número en un papel. Los que ocupan muchos bits se escriben como se cuentan: 2⁶⁴ − 1. */
function escrito(numero: bigint): string {
  for (const [bits, potencia] of [
    [64n, '2⁶⁴'],
    [32n, '2³²'],
  ] as const) {
    const falta = 2n ** bits - numero;
    if (falta > 0n && falta < 1000n) return `${potencia} − ${falta}`;
  }
  return String(numero).replace('-', '−');
}
type DeDosManeras = readonly [conSigno: string, sinSigno: string];
/** Lo que vale un número de las dos maneras. */
export const lecturas = (isa: Isa, numero: number): DeDosManeras => [
  escrito(leido(isa, numero, true)),
  escrito(leido(isa, numero, false)),
];
/** Qué hace la ALU con los dos números. */
export type Cuenta = 'resta' | 'y';
/** La cuenta hecha con números de verdad, que no se acaban en ocho bits. */
export function cuentas(isa: Isa, a: number, b: number, cuenta: Cuenta): DeDosManeras {
  const una = (conSigno: boolean): string => {
    const [uno, otro] = [leido(isa, a, conSigno), leido(isa, b, conSigno)];
    if (cuenta === 'y') return `${escrito(uno)} y ${escrito(otro)} = ${escrito(leido(isa, a & b, conSigno))}`;
    return `${escrito(uno)} − ${otro < 0n ? `(${escrito(otro)})` : escrito(otro)} = ${escrito(uno - otro)}`;
  };
  return [una(true), una(false)];
}

/** Una bandera que tiene que valer algo, o SF y OF, que tienen que ser iguales o distintas. */
export type Pide = { readonly bandera: Bandera; readonly vale: Bit } | { readonly iguales: boolean };
const NO_DA_CERO = { bandera: 'zf', vale: 0 } as const;
export const PIDE = {
  jg: [{ iguales: true }, NO_DA_CERO],
  jge: [{ iguales: true }],
  jl: [{ iguales: false }],
  js: [{ bandera: 'sf', vale: 1 }],
  jne: [NO_DA_CERO],
  ja: [{ bandera: 'cf', vale: 0 }, NO_DA_CERO],
  jae: [{ bandera: 'cf', vale: 0 }],
  'b.gt': [{ iguales: true }, NO_DA_CERO],
  'b.hi': [{ bandera: 'cf', vale: 1 }, NO_DA_CERO],
} as const satisfies Readonly<Record<string, readonly Pide[]>>;
export type NombreDeSalto = keyof typeof PIDE;

export const cumple = (pide: Pide, valores: Valores): boolean =>
  'iguales' in pide ? (valores.sf === valores.of) === pide.iguales : valores[pide.bandera] === pide.vale;
export const salta = (salto: NombreDeSalto, valores: Valores): boolean =>
  PIDE[salto].every((pide) => cumple(pide, valores));

/** `blt a1, a0` y `bltu a1, a0`: si el segundo número es menor que el primero, con signo o sin él. */
export function saltaEnRiscv(a: number, b: number, conSigno: boolean): boolean {
  const leido = (numero: number): bigint => (conSigno ? BigInt(numero) : BigInt.asUintN(64, BigInt(numero)));
  return leido(b) < leido(a);
}
