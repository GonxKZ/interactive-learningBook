/** El árbol de Fenwick: un array en el que se va de una casilla a otra quitando o sumando el uno más bajo. */
import { registrar, subir, tomar } from './casillas.ts';
import type { Manera } from './hechos.ts';
import { elementosDe, unoMasBajo } from './modelo.ts';

export const fenwick: Manera = {
  preguntar: (g, forma, { desde, hasta }) => {
    const sumadas = new Set<number>();
    /** Los que van delante del primero que se pide: lo que suman hay que restarlo. */
    const delante = desde - 1;
    let lleva = 0;
    for (const [signo, primera] of [
      [1, hasta],
      [-1, delante],
    ] as const) {
      for (let casilla = primera; casilla > 0; casilla -= unoMasBajo(casilla)) {
        const tomada = tomar(g, forma, casilla);
        lleva += signo * tomada.valor;
        const siguiente = casilla - unoMasBajo(casilla);
        const luegoResta = signo === 1 && siguiente === 0 ? delante : 0;
        const yaSumada = sumadas.has(casilla);
        const va = siguiente + luegoResta;
        const registros = registrar(g, { lleva, va: va === 0 ? [] : [va] });
        g.paso({ tipo: 'toma', tomada, signo, lleva, siguiente, luegoResta, yaSumada, registros });
        sumadas.add(casilla);
      }
    }
    return lleva;
  },
  anadir: (g, forma, operacion) => {
    subir(g, forma, operacion, {
      en: 'fenwick',
      primera: (elemento) => elemento,
      siguiente: (casilla) => {
        const otra = casilla + unoMasBajo(casilla);
        return otra > elementosDe(forma) ? 0 : otra;
      },
    });
  },
};
