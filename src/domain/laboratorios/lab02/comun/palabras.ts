/**
 * Lo que comparten las frases de las mesas del laboratorio 2: contar cosas, enumerarlas y escribir
 * direcciones. Los números los escribe `numeroEscrito`, como en el resto del libro.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';

/** «1 fallo», «8 fallos». */
export function contar(cuantos: number, singular: string, plural = `${singular}s`): string {
  return `${numeroEscrito(cuantos)} ${cuantos === 1 ? singular : plural}`;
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
