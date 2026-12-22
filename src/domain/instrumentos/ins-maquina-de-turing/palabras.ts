/** Cómo se dicen las casillas, los símbolos y las filas de la tabla. */
import type { Orden } from './maquina.ts';
import { BLANCO, SE_PARA } from './maquina.ts';

export const conSigno = (casilla: number): string => (casilla < 0 ? `−${-casilla}` : String(casilla));

export const haciaDonde = ({ mueve }: Orden): string => (mueve === 1 ? 'a la derecha' : 'a la izquierda');

/** Las cifras son «un 7» y las letras, «una a». */
const unSimbolo = (simbolo: string): string => `${/\p{L}/u.test(simbolo) ? 'una' : 'un'} ${simbolo}`;

/** «está en blanco», «tiene un 0», «tiene una a». */
export const loQueHay = (simbolo: string): string =>
  simbolo === BLANCO ? 'está en blanco' : `tiene ${unSimbolo(simbolo)}`;

/** Lo que manda una fila, con el verbo en el modo que pida la frase. */
export function loQueManda(orden: Orden, modo: 'hace' | 'que-haga'): string {
  const hace = modo === 'hace';
  const { lee, escribe, sigue } = orden;
  const escritura =
    escribe === lee
      ? hace
        ? 'la deja como está'
        : 'la deje como está'
      : escribe === BLANCO
        ? hace
          ? 'la borra'
          : 'la borre'
        : `${hace ? 'escribe' : 'escriba'} ${unSimbolo(escribe)}`;
  const paso =
    sigue === SE_PARA ? (hace ? 'se para' : 'se pare') : `${hace ? 'pasa' : 'pase'} al estado ${sigue}`;
  return `${escritura}, ${hace ? 'va' : 'vaya'} ${haciaDonde(orden)} y ${paso}`;
}
