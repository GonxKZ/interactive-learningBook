/** Cómo se llama cada profundidad para quien lee, y lo que se dice al pie de la figura. */
import type { Profundidad } from '#dominio/evidencia/evidencia.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

export const NOMBRES: Readonly<Record<Profundidad, string>> = {
  fuente: 'el código',
  gramatica: 'la gramática',
  semantica: 'el significado',
  arbol: 'el árbol del compilador',
  intermedia: 'el código intermedio',
  ensamblador: 'el ensamblador',
  bytes: 'los bytes',
  maquina: 'la máquina',
};

const escritas = (cuantas: number): string =>
  cuantas === 1 ? 'una línea' : `${numeroEscrito(cuantas)} líneas`;

export const yMas = (quedan: number): string => `y ${escritas(quedan)} más`;

/** Lo que se enciende en el corte. `capas` son las que tienen alguna línea del símbolo. */
export function decirCorte(lineas: number, capas: number, todas: number): string {
  const salen = lineas === 1 ? 'sale una línea' : `salen ${escritas(lineas)}`;
  if (todas === 1) return salen;
  if (capas === todas) return `${salen}, repartidas en las ${numeroEscrito(todas)} capas`;
  const donde = capas === 1 ? 'una capa' : `${numeroEscrito(capas)} capas`;
  return `${salen}, en ${donde} de ${numeroEscrito(todas)}`;
}

/** Lo que se enciende en una página, que puede tener varias capas. */
export function decirCapa(encendidas: number, todas: number, capas: number): string {
  if (encendidas === 0) return 'aquí no sale ninguna línea';
  const salen = encendidas === 1 ? 'aquí sale una' : `aquí salen ${numeroEscrito(encendidas)}`;
  const de = `${salen} de ${numeroEscrito(todas)} líneas`;
  return capas === 1 ? de : `${de}, contando las ${numeroEscrito(capas)} capas`;
}

/** «Al ensamblador», «a los bytes». */
export const haciaAbajo = (nombre: string): string => `a ${nombre}`.replace(/^a el /u, 'al ');
