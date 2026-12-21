/** Piezas de texto que repiten las narraciones de todas las mesas. */

/** «3, 9 y 12». */
export function enumerar(partes: readonly string[]): string {
  if (partes.length < 2) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

/** «1 línea», «3 líneas». */
export function cuantas(numero: number, singular: string, plural: string): string {
  return `${numero} ${numero === 1 ? singular : plural}`;
}

/** Una dirección como la escribe un depurador: «0x1c». */
export function hex(direccion: number): string {
  return `0x${direccion.toString(16)}`;
}
