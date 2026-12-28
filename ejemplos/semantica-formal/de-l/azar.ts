// Programas al azar. La mayoría no tienen sentido, y es lo que se busca.
import type { Nodo } from './arbol.ts';
import { crea } from './valores.ts';

export class Azar {
  private semilla: number;
  constructor(semilla: number) {
    this.semilla = semilla;
  }
  /** Un número de 0 a n − 1. Con la misma semilla salen siempre los mismos. */
  hasta(n: number): number {
    this.semilla = (Math.imul(this.semilla, 1664525) + 1013904223) >>> 0;
    return Math.floor((this.semilla / 2 ** 32) * n);
  }
  uno<T>(lista: readonly [T, ...T[]]): T {
    return lista[this.hasta(lista.length)] ?? lista[0];
  }
}
const NOMBRES = ['a', 'b', 'c'] as const;
const SIGNOS = [
  '+',
  '-',
  '*',
  '/',
  '%',
  '==',
  '!=',
  '<',
  '>=',
  'y',
  'o',
] as const;

export function expresion(z: Azar, fondo: number): Nodo {
  const cual = z.hasta(fondo === 0 ? 5 : 12);
  if (cual < 2) return crea('nombre', z.uno(NOMBRES));
  if (cual < 4)
    return crea(
      'entero',
      z.uno(['0', '1', '2', '7', '9223372036854775807']),
    );
  if (cual === 4) return crea('bool', z.uno(['cierto', 'falso']));
  if (cual === 5)
    return crea('unaria', z.uno(['no', '-']), expresion(z, fondo - 1));
  const [a, b] = [expresion(z, fondo - 1), expresion(z, fondo - 1)];
  return crea('binaria', z.uno(SIGNOS), a, b);
}

function sentencia(z: Azar, fondo: number): Nodo {
  const nombre = z.uno(NOMBRES);
  const cual = z.hasta(fondo === 0 ? 5 : 8);
  if (cual < 2) return crea('var', nombre, expresion(z, 2));
  if (cual < 4) return crea('asigna', nombre, expresion(z, 2));
  if (cual === 4) {
    const dato = crea(
      'llamada',
      '(',
      crea('nombre', 'texto'),
      expresion(z, 1),
    );
    return crea('llamada', '(', crea('nombre', 'escribe'), dato);
  }
  const bloque = () => crea('bloque', '', ...sentencias(z, fondo - 1, 2));
  if (cual === 5)
    return crea(
      'para',
      nombre,
      crea('entero', '0'),
      crea('entero', '3'),
      bloque(),
    );
  const si = [expresion(z, 1), bloque()];
  return crea('si', '', ...si, ...(z.hasta(2) === 0 ? [bloque()] : []));
}
export const sentencias = (z: Azar, fondo: number, mas: number): Nodo[] =>
  Array.from({ length: 1 + z.hasta(mas) }, () => sentencia(z, fondo));

/** Un programa entero, con sus tres variables declaradas al principio. */
export const programaAlAzar = (z: Azar): Nodo[] => [
  crea('var', 'a', crea('entero', '7')),
  crea('var', 'b', crea('entero', '2')),
  crea('var', 'c', crea('bool', 'cierto')),
  ...sentencias(z, 2, 4),
];
