/** El texto de cada programa, línea a línea, y cómo se dice lo que contesta y lo que hace cada uno. */
import type { Decisor, Programa, Resultado } from './decisores.ts';

/** «1000», «500 000», con un espacio estrecho que no se parte. */
export const conMillares = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replace(/\B(?=(?:\d{3})+$)/gu, '\u202f');

export const tantosPasos = (pasos: number): string =>
  pasos === 1 ? '1 paso' : `${conMillares(pasos)} pasos`;

export const enPalabras = (respuesta: 'se-para' | 'no-se-para'): string =>
  respuesta === 'se-para' ? 'se para' : 'no se para';

export interface Linea {
  readonly codigo: string;
  readonly queHace: string;
}

const linea = (codigo: string, queHace: string): Linea => ({ codigo, queHace });
const CIERRA = linea('}', 'Aquí acaba, y el programa se para.');

export function lineasDe(programa: Programa): readonly Linea[] {
  switch (programa.tipo) {
    case 'contraria':
      return [
        linea('void contraria(void) {', 'Empieza el programa.'),
        linea(
          '    if (se_para(contraria) == 1)',
          'Le pregunta al decisor qué hará ella misma. Un 1 quiere decir que se para.',
        ),
        linea('        while (1) { }', 'Da vueltas sin hacer nada.'),
        CIERRA,
      ];
    case 'cuenta': {
      const hasta = String(programa.hasta);
      return [
        linea('void cuenta(void) {', 'Empieza el programa.'),
        linea('    entero i = 0;', 'Guarda la cuenta.'),
        linea(
          `    while (i < ${hasta}) i = i + 1;`,
          `Suma uno hasta llegar a ${conMillares(programa.hasta)}.`,
        ),
        CIERRA,
      ];
    }
    case 'da-vueltas':
      return [
        linea('void vueltas(void) {', 'Empieza el programa.'),
        linea('    while (1) { }', 'Da vueltas sin hacer nada.'),
        CIERRA,
      ];
    case 'cuenta-sin-fin':
      return [
        linea('void sin_fin(void) {', 'Empieza el programa.'),
        linea('    entero i = 0;', 'Guarda la cuenta.'),
        linea('    while (1) i = i + 1;', 'Suma uno, y otro, y otro. El número nunca es el mismo.'),
        CIERRA,
      ];
  }
}

/** La línea en la que se queda si no acaba. La última, si acaba. */
export function dondeSeQueda(programa: Programa, resultado: Resultado): number {
  const lineas = lineasDe(programa).length;
  if (resultado.tipo === 'se-para') return lineas;
  // Una contraria que no se repite sigue esperando la respuesta.
  return programa.tipo === 'contraria' && !resultado.repite ? 2 : lineas - 1;
}

export function nombreDeDecisor(decisor: Decisor): string {
  switch (decisor.tipo) {
    case 'siempre-si':
      return 'siempre dice que se para';
    case 'siempre-no':
      return 'siempre dice que no se para';
    case 'limite':
      return `espera ${tantosPasos(decisor.pasos)}`;
    case 'repeticion':
      return 'busca repeticiones';
  }
}

export function comoDecide(decisor: Decisor): string {
  switch (decisor.tipo) {
    case 'siempre-si':
      return 'Contesta que se para sin mirar el programa.';
    case 'siempre-no':
      return 'Contesta que no se para sin mirar el programa.';
    case 'limite':
      return `Ejecuta una copia del programa. Si se para en ${tantosPasos(decisor.pasos)} o menos, contesta que se para. Si no, contesta que no.`;
    case 'repeticion':
      return 'Ejecuta una copia del programa hasta que se para o hasta que vuelve a un estado por el que ya había pasado. No tiene límite de pasos.';
  }
}

export const nombreDePrograma = (programa: Programa): string =>
  ({
    contraria: 'contraria',
    cuenta: 'cuenta',
    'da-vueltas': 'vueltas',
    'cuenta-sin-fin': 'sin_fin',
  })[programa.tipo];
