/**
 * Lo que comparten las frases de las mesas del laboratorio 2: contar cosas, enumerarlas y escribir
 * números y direcciones como se escriben en el resto del libro.
 */

/** Espacio que no se parte al final de un renglón. */
const FIJO = '\u00a0';

/** Un entero con sus cifras de tres en tres a partir de cinco: «4096», «56 320». */
export function numero(valor: number): string {
  const cifras = Math.abs(valor).toString();
  const agrupadas = cifras.length < 5 ? cifras : cifras.replace(/\B(?=(?:\d{3})+$)/gu, FIJO);
  return valor < 0 ? `−${agrupadas}` : agrupadas;
}

/** Un número con un decimal como mucho, y con coma: «0,9», «27». */
export function decimal(valor: number): string {
  const [entera = '0', decima = ''] = (Math.round(valor * 10) / 10).toString().split('.');
  return `${numero(Number(entera))}${decima === '' ? '' : `,${decima}`}`;
}

/** «1 fallo», «8 fallos». */
export function contar(cuantos: number, singular: string, plural = `${singular}s`): string {
  return `${numero(cuantos)} ${cuantos === 1 ? singular : plural}`;
}

/** «a», «a y b», «a, b y c». */
export function enumerar(cosas: readonly string[]): string {
  if (cosas.length < 2) return cosas.join('');
  return `${cosas.slice(0, -1).join(', ')} y ${cosas.slice(-1).join('')}`;
}

/** Una dirección en hexadecimal con al menos `cifras` cifras: «0x048». */
export function hexadecimal(direccion: number, cifras = 1): string {
  return `0x${direccion.toString(16).padStart(cifras, '0')}`;
}

/** Los `cuantos` bits de menos peso de un número, del más alto al más bajo: «0100». */
export function enBinario(valor: number, cuantos: number): string {
  return cuantos === 0 ? '' : valor.toString(2).padStart(cuantos, '0').slice(-cuantos);
}

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
