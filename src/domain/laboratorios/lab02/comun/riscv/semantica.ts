/**
 * Lo que hace cada instrucción con los valores de sus registros fuente. Es una función pura: no lee
 * registros ni memoria, solo los números que le llegan, y así la usan igual la máquina que ejecuta de
 * una en una y las tuberías, que reparten el trabajo entre etapas y pueden pasarle valores adelantados.
 *
 * Los enteros van con signo, en 32 bits. Los registros de coma flotante guardan los 32 bits del número
 * tal cual, también como entero con signo. Una operación de coma flotante se hace en doble precisión y
 * se redondea una vez a sencilla al par más cercano: para sumar, restar, multiplicar, dividir y sacar la
 * raíz, ese doble paso da lo mismo que redondear el resultado exacto, porque 53 ≥ 2·24 + 2.
 *
 * Fuente: riscv-2026-isa-spec, apartados 2.1.4 a 2.1.6 (págs. 31-38), 4.5 (págs. 68-70) y 6.1
 * (págs. 131-139).
 */
import type { Instruccion } from './instrucciones.ts';
import type { Ancho } from './memoria.ts';

export type Efecto =
  | { readonly tipo: 'valor'; readonly valor: number }
  | { readonly tipo: 'bifurcacion'; readonly tomada: boolean; readonly destino: number }
  | { readonly tipo: 'salto'; readonly destino: number; readonly valor: number }
  | { readonly tipo: 'carga'; readonly direccion: number; readonly ancho: Ancho; readonly conSigno: boolean }
  | {
      readonly tipo: 'almacenamiento';
      readonly direccion: number;
      readonly ancho: Ancho;
      readonly valor: number;
    };

/** El NaN que deja cualquier operación sin resultado (apartado 6.1.3, pág. 134). */
export const NAN_CANONICO = 0x7fc00000;

const MAXIMO = 0x7fffffff;
const MINIMO = -0x80000000;

const espacio = new DataView(new ArrayBuffer(4));

/** El número que representan unos bits de coma flotante sencilla. */
export function aNumero(bits: number): number {
  espacio.setInt32(0, bits);
  return espacio.getFloat32(0);
}

/** Los bits del número de coma flotante sencilla más cercano, con empate al par; un NaN da el canónico. */
export function aBits(numero: number): number {
  if (Number.isNaN(numero)) return NAN_CANONICO;
  espacio.setFloat32(0, numero);
  return espacio.getInt32(0);
}

const valor = (resultado: number): Efecto => ({ tipo: 'valor', valor: resultado | 0 });

const bifurcacion = (tomada: boolean, pc: number, inmediato: number): Efecto => ({
  tipo: 'bifurcacion',
  tomada,
  destino: (pc + inmediato) >>> 0,
});

const carga = (a: number, inmediato: number, ancho: Ancho, conSigno: boolean): Efecto => ({
  tipo: 'carga',
  direccion: (a + inmediato) >>> 0,
  ancho,
  conSigno,
});

const almacenamiento = (a: number, b: number, inmediato: number, ancho: Ancho): Efecto => ({
  tipo: 'almacenamiento',
  direccion: (a + inmediato) >>> 0,
  ancho,
  valor: b,
});

/** Los 32 bits de arriba del producto de 64. */
const alto = (x: bigint, y: bigint): number => Number(BigInt.asIntN(32, (x * y) >> 32n));

const sinSigno = (entero: number): number => entero >>> 0;

/** Redondea a entero con un modo del campo `rm` (tabla 26). El dinámico usa `frm`, que vale 0. */
function redondear(numero: number, modo: number): number {
  switch (modo) {
    case 1:
      return Math.trunc(numero);
    case 2:
      return Math.floor(numero);
    case 3:
      return Math.ceil(numero);
    case 4:
      return Math.sign(numero) * Math.floor(Math.abs(numero) + 0.5);
    default: {
      const abajo = Math.floor(numero);
      const resto = numero - abajo;
      if (resto !== 0.5) return resto < 0.5 ? abajo : abajo + 1;
      return abajo % 2 === 0 ? abajo : abajo + 1;
    }
  }
}

/** Mínimo o máximo: -0 va antes que +0, un NaN se descarta y dos dan el canónico. */
function extremo(a: number, b: number, minimo: boolean): number {
  const [x, y] = [aNumero(a), aNumero(b)];
  if (Number.isNaN(x)) return Number.isNaN(y) ? NAN_CANONICO : b;
  if (Number.isNaN(y)) return a;
  if (x === y) return minimo ? a | b : a & b;
  return x < y === minimo ? a : b;
}

/** La máscara de diez bits de `fclass.s`, con un solo bit encendido (tabla 30). */
export function clasificar(bits: number): number {
  const negativo = bits < 0;
  const exponente = (bits >>> 23) & 0xff;
  const fraccion = bits & 0x7fffff;
  if (exponente === 0xff) {
    if (fraccion === 0) return negativo ? 1 << 0 : 1 << 7;
    return (fraccion & 0x400000) === 0 ? 1 << 8 : 1 << 9;
  }
  if (exponente === 0) {
    if (fraccion === 0) return negativo ? 1 << 3 : 1 << 4;
    return negativo ? 1 << 2 : 1 << 5;
  }
  return negativo ? 1 << 1 : 1 << 6;
}

/** De coma flotante a entero con signo, saturando; un NaN cuenta como el mayor (tabla 29). */
function aEntero(bits: number, modo: number): number {
  const numero = aNumero(bits);
  if (Number.isNaN(numero)) return MAXIMO;
  const entero = redondear(numero, modo);
  if (entero > MAXIMO) return MAXIMO;
  return entero < MINIMO ? MINIMO : entero;
}

/** De coma flotante a entero sin signo, saturando; un NaN cuenta como el mayor (tabla 29). */
function aNatural(bits: number, modo: number): number {
  const numero = aNumero(bits);
  if (Number.isNaN(numero)) return -1;
  const entero = redondear(numero, modo);
  if (entero > 0xffffffff) return -1;
  return entero < 0 ? 0 : entero;
}

/**
 * Lo que hace `instruccion` en la dirección `pc` si su primer registro fuente vale `a` y el segundo
 * `b`. Una carga o un almacenamiento solo dicen la dirección y el ancho: la memoria la toca quien llama.
 */
export function calcular(instruccion: Instruccion, a: number, b: number, pc: number): Efecto {
  const { operacion, inmediato, redondeo } = instruccion;
  switch (operacion) {
    case 'lui':
      return valor(inmediato << 12);
    case 'auipc':
      return valor(pc + (inmediato << 12));
    case 'jal':
      return { tipo: 'salto', destino: (pc + inmediato) >>> 0, valor: (pc + 4) | 0 };
    case 'jalr':
      return { tipo: 'salto', destino: ((a + inmediato) & ~1) >>> 0, valor: (pc + 4) | 0 };
    case 'beq':
      return bifurcacion(a === b, pc, inmediato);
    case 'bne':
      return bifurcacion(a !== b, pc, inmediato);
    case 'blt':
      return bifurcacion(a < b, pc, inmediato);
    case 'bge':
      return bifurcacion(a >= b, pc, inmediato);
    case 'bltu':
      return bifurcacion(sinSigno(a) < sinSigno(b), pc, inmediato);
    case 'bgeu':
      return bifurcacion(sinSigno(a) >= sinSigno(b), pc, inmediato);
    case 'lb':
      return carga(a, inmediato, 1, true);
    case 'lh':
      return carga(a, inmediato, 2, true);
    case 'lw':
    case 'flw':
      return carga(a, inmediato, 4, true);
    case 'lbu':
      return carga(a, inmediato, 1, false);
    case 'lhu':
      return carga(a, inmediato, 2, false);
    case 'sb':
      return almacenamiento(a, b, inmediato, 1);
    case 'sh':
      return almacenamiento(a, b, inmediato, 2);
    case 'sw':
    case 'fsw':
      return almacenamiento(a, b, inmediato, 4);
    case 'addi':
      return valor(a + inmediato);
    case 'slti':
      return valor(a < inmediato ? 1 : 0);
    case 'sltiu':
      return valor(sinSigno(a) < sinSigno(inmediato) ? 1 : 0);
    case 'xori':
      return valor(a ^ inmediato);
    case 'ori':
      return valor(a | inmediato);
    case 'andi':
      return valor(a & inmediato);
    case 'slli':
      return valor(a << inmediato);
    case 'srli':
      return valor(a >>> inmediato);
    case 'srai':
      return valor(a >> inmediato);
    case 'add':
      return valor(a + b);
    case 'sub':
      return valor(a - b);
    case 'sll':
      return valor(a << (b & 31));
    case 'slt':
      return valor(a < b ? 1 : 0);
    case 'sltu':
      return valor(sinSigno(a) < sinSigno(b) ? 1 : 0);
    case 'xor':
      return valor(a ^ b);
    case 'srl':
      return valor(a >>> (b & 31));
    case 'sra':
      return valor(a >> (b & 31));
    case 'or':
      return valor(a | b);
    case 'and':
      return valor(a & b);
    case 'mul':
      return valor(Math.imul(a, b));
    case 'mulh':
      return valor(alto(BigInt(a), BigInt(b)));
    case 'mulhsu':
      return valor(alto(BigInt(a), BigInt(sinSigno(b))));
    case 'mulhu':
      return valor(alto(BigInt(sinSigno(a)), BigInt(sinSigno(b))));
    case 'div':
      return valor(b === 0 ? -1 : Math.trunc(a / b));
    case 'divu':
      return valor(b === 0 ? -1 : Math.trunc(sinSigno(a) / sinSigno(b)));
    case 'rem':
      return valor(b === 0 ? a : a % b);
    case 'remu':
      return valor(b === 0 ? a : sinSigno(a) % sinSigno(b));
    case 'fadd.s':
      return valor(aBits(aNumero(a) + aNumero(b)));
    case 'fsub.s':
      return valor(aBits(aNumero(a) - aNumero(b)));
    case 'fmul.s':
      return valor(aBits(aNumero(a) * aNumero(b)));
    case 'fdiv.s':
      return valor(aBits(aNumero(a) / aNumero(b)));
    case 'fsqrt.s':
      return valor(aBits(Math.sqrt(aNumero(a))));
    case 'fsgnj.s':
      return valor((a & MAXIMO) | (b & MINIMO));
    case 'fsgnjn.s':
      return valor((a & MAXIMO) | (~b & MINIMO));
    case 'fsgnjx.s':
      return valor(a ^ (b & MINIMO));
    case 'fmin.s':
      return valor(extremo(a, b, true));
    case 'fmax.s':
      return valor(extremo(a, b, false));
    case 'fcvt.w.s':
      return valor(aEntero(a, redondeo));
    case 'fcvt.wu.s':
      return valor(aNatural(a, redondeo));
    case 'fcvt.s.w':
      return valor(aBits(a));
    case 'fcvt.s.wu':
      return valor(aBits(sinSigno(a)));
    case 'fmv.x.w':
    case 'fmv.w.x':
      return valor(a);
    case 'feq.s':
      return valor(aNumero(a) === aNumero(b) ? 1 : 0);
    case 'flt.s':
      return valor(aNumero(a) < aNumero(b) ? 1 : 0);
    case 'fle.s':
      return valor(aNumero(a) <= aNumero(b) ? 1 : 0);
    case 'fclass.s':
      return valor(clasificar(a));
  }
}
