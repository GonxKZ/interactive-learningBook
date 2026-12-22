/** Trozos de frase que comparten las mesas. */
import { escribirNumero } from './bytes.ts';

export type Lenguaje = 'c' | 'cpp' | 'java' | 'rust';

export const LENGUAJES: Readonly<Record<Lenguaje, string>> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  rust: 'Rust',
};

/** «a, b y c», con «e» delante de una i. */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  if (partes.length === 1) return ultima;
  return `${partes.slice(0, -1).join(', ')} ${/^h?i/iu.test(ultima) ? 'e' : 'y'} ${ultima}`;
}

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${escribirNumero(cuantos)} ${cuantos === 1 ? uno : varios}`;
