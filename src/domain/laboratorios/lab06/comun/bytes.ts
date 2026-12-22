/** Los bytes de cada valor en la memoria de un x86-64 y cómo se escriben para que se puedan leer. */
import { escritor } from '../../../texto/numeros.ts';

const EN_ORDEN = true;

export function octetosDeEntero(valor: number | bigint, cuantos: number): readonly number[] {
  let resto = BigInt.asUintN(8 * cuantos, BigInt(valor));
  return Array.from({ length: cuantos }, () => {
    const octeto = Number(resto & 0xffn);
    resto >>= 8n;
    return octeto;
  });
}

export function octetosDeReal(valor: number): readonly number[] {
  const vista = new DataView(new ArrayBuffer(8));
  vista.setFloat64(0, valor, EN_ORDEN);
  return Array.from({ length: 8 }, (_, posicion) => vista.getUint8(posicion));
}

/** Sin signo. Sirve para direcciones y tamaños, que caben de sobra en un número exacto. */
export const enteroDeOctetos = (octetos: readonly number[]): number =>
  octetos.reduceRight((suma, octeto) => suma * 256 + octeto, 0);

/** Con signo, en complemento a dos. */
export function enteroConSignoDeOctetos(octetos: readonly number[]): number {
  const leido = octetos.reduceRight((suma, octeto) => (suma << 8n) | BigInt(octeto), 0n);
  return Number(BigInt.asIntN(8 * octetos.length, leido));
}

export function realDeOctetos(octetos: readonly number[]): number {
  const vista = new DataView(new ArrayBuffer(8));
  octetos.forEach((octeto, posicion) => {
    vista.setUint8(posicion, octeto);
  });
  return vista.getFloat64(0, EN_ORDEN);
}

/** «0x5555 5556 b040»: de cuatro en cuatro cifras, contando desde la derecha. */
export const escribirDireccion = (direccion: number): string =>
  `0x${direccion.toString(16).replace(/(?<=.)(?=(?:.{4})+$)/gu, ' ')}`;

/** «40 b0 56», en el orden en que están en la memoria. «··» es un byte que no significa nada. */
export const escribirOctetos = (octetos: readonly (number | null)[]): string =>
  octetos.map((octeto) => octeto?.toString(16).padStart(2, '0') ?? '··').join(' ');

const ARRIBA = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'] as const;

const enAlto = (exponente: string): string =>
  exponente
    .replace('+', '')
    .replace('-', '⁻')
    .replace(/\d/gu, (cifra) => ARRIBA[Number(cifra)] ?? '');

const conCuatroDecimales = escritor({ maximumFractionDigits: 4 });

/** Con coma decimal y cuatro decimales como mucho; con potencias de diez si es tan pequeño o tan grande que no se leería. */
export function escribirNumero(valor: number): string {
  const signo = valor < 0 ? '−' : '';
  const absoluto = Math.abs(valor);
  if (!Number.isFinite(valor)) return Number.isNaN(valor) ? 'NaN' : `${signo}∞`;
  if ((absoluto > 0 && absoluto < 0.0001) || absoluto >= 1e21) {
    const [mantisa = '', exponente = ''] = absoluto.toExponential(1).split('e');
    return `${signo}${mantisa.replace('.', ',').replace(',0', '')}·10${enAlto(exponente)}`;
  }
  return conCuatroDecimales(valor);
}
