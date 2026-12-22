/** Piezas de texto que repiten las narraciones de todas las mesas. */

/** «3, 9 y 12». */
export function enumerar(partes: readonly string[]): string {
  if (partes.length < 2) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

/** Un entero como en el resto del libro: «4096» y, desde cinco cifras, de tres en tres: «65 536». */
export function entero(numero: number): string {
  return Math.abs(numero) < 10_000 ? String(numero) : String(numero).replace(/\B(?=(?:\d{3})+$)/gu, '\u202F');
}

/** Un número con un decimal y coma, o sin él si es entero: «1,5», «2». */
export function decimal(numero: number): string {
  const [entera = '0', fraccion = '0'] = numero.toFixed(1).split('.');
  return fraccion === '0' ? entero(Number(entera)) : `${entero(Number(entera))},${fraccion}`;
}

/** «1 línea», «3 líneas». */
export function cuantas(numero: number, singular: string, plural: string): string {
  return `${entero(numero)} ${numero === 1 ? singular : plural}`;
}

/** Una dirección como la escribe un depurador: «0x1c». */
export function hex(direccion: number): string {
  return `0x${direccion.toString(16)}`;
}

/** «32 KiB», «48 bytes». */
export function tamano(bytes: number): string {
  if (bytes >= 1024 && bytes % 1024 === 0) return `${entero(bytes / 1024)} KiB`;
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
