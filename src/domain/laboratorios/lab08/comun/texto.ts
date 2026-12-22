/** Piezas de texto que repiten las narraciones de todas las mesas. */
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';

/** «3, 9 y 12». */
export function enumerar(partes: readonly string[]): string {
  if (partes.length < 2) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

/** Un número con un decimal como mucho: «1,5», «2». */
export const decimal = escritor({ maximumFractionDigits: 1 });

/** Un número que ha pedido el lector. Puede no ser ninguno, y entonces se dice lo que ha llegado. */
export const loPedido = (numero: number): string =>
  Number.isFinite(numero) ? numeroEscrito(numero) : String(numero);

/** «1 línea», «3 líneas». */
export function cuantas(numero: number, singular: string, plural: string): string {
  return `${numeroEscrito(numero)} ${numero === 1 ? singular : plural}`;
}

/** Una dirección como la escribe un depurador: «0x1c». */
export function hex(direccion: number): string {
  return `0x${direccion.toString(16)}`;
}

/** «32 KiB», «48 bytes». */
export function tamano(bytes: number): string {
  if (bytes >= 1024 && bytes % 1024 === 0) return `${numeroEscrito(bytes / 1024)} KiB`;
  return cuantas(bytes, 'byte', 'bytes');
}

/** La primera letra en mayúscula: «meter el 5» pasa a «Meter el 5». */
export function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** La primera letra en minúscula, para seguir una frase. */
export function conMinuscula(texto: string): string {
  return texto.charAt(0).toLowerCase() + texto.slice(1);
}
