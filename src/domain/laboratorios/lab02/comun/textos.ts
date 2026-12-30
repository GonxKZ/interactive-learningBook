/** Cómo se dicen los números y los finales de un programa en las mesas del laboratorio 2. */
import { numeroEscrito } from '../../../texto/numeros.ts';
import type { CausaDeParada, Parada } from './riscv/maquina.ts';

export const hexadecimal = (valor: number): string => `0x${(valor >>> 0).toString(16)}`;

/** «a», «a y b», «a, b y c». */
export const listar = (nombres: readonly string[]): string =>
  nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

/** «1 ciclo», «3 ciclos». */
export const contar = (cuantos: number, singular: string, plural: string): string =>
  `${numeroEscrito(cuantos)} ${cuantos === 1 ? singular : plural}`;

const FALLO: Readonly<Record<Exclude<CausaDeParada, 'fin'>, string>> = {
  'salto-desalineado': 'salta a una dirección que no es múltiplo de 4',
  'fuera-del-codigo': 'manda buscar donde no hay código',
  'carga-desalineada': 'lee en una dirección que no es múltiplo de su tamaño',
  'carga-fuera-de-memoria': 'lee fuera de la memoria de datos',
  'almacenamiento-desalineado': 'escribe en una dirección que no es múltiplo de su tamaño',
  'almacenamiento-fuera-de-memoria': 'escribe fuera de la memoria de datos',
};

export function contarParada({ causa, pc, direccion }: Parada): string {
  if (causa === 'fin') return 'El programa ha terminado';
  if (causa === 'fuera-del-codigo') return `El programa ${FALLO[causa]}, en ${hexadecimal(direccion)}`;
  return `La instrucción de ${hexadecimal(pc)} ${FALLO[causa]}, ${hexadecimal(direccion)}, y el programa se detiene`;
}
