/** Los bloques que dice la lámina de la disposición de van Emde Boas, contados. */
import { describe, expect, it } from 'vitest';
import lamina from '../contenido/laminas/lam-disposicion-van-emde-boas/lamina.ts';

const PISOS = 4;
const POR_BLOQUE = 4;

const porPisos = Array.from({ length: 2 ** PISOS - 1 }, (_, i) => i + 1);

function enVanEmdeBoas(raiz: number, alto: number): readonly number[] {
  if (alto === 1) return [raiz];
  const arriba = Math.floor(alto / 2);
  const deAbajo = Array.from({ length: 2 ** arriba }, (_, cual) => raiz * 2 ** arriba + cual);
  return [...enVanEmdeBoas(raiz, arriba), ...deAbajo.flatMap((otra) => enVanEmdeBoas(otra, alto - arriba))];
}

const porClaves = (raiz: number): readonly number[] =>
  raiz >= 2 ** PISOS ? [] : [...porClaves(2 * raiz), raiz, ...porClaves(2 * raiz + 1)];

const camino = (hoja: number): readonly number[] =>
  Array.from({ length: PISOS }, (_, sube) => hoja >> (PISOS - 1 - sube));

const bloques = (orden: readonly number[], hoja: number): number =>
  new Set(camino(hoja).map((nodo) => Math.floor(orden.indexOf(nodo) / POR_BLOQUE))).size;

describe('quince nodos en bloques de cuatro', () => {
  it.each([
    ['pisos', porPisos, 22, 3],
    ['emde', enVanEmdeBoas(1, PISOS), 17, 2],
    ['claves', porClaves(1), 18, 2],
  ] as const)('%s', (id, orden, entreTodas, elTrece) => {
    expect(orden.toSorted((uno, otro) => uno - otro)).toEqual(porPisos);
    const hojas = porPisos.filter((nodo) => nodo >= 2 ** (PISOS - 1));
    expect(hojas.reduce((suma, hoja) => suma + bloques(orden, hoja), 0)).toBe(entreTodas);
    expect(bloques(orden, 13)).toBe(elTrece);
    const pieza = lamina.piezas.find((una) => una.id === id);
    expect(pieza?.detalle?.join(' ')).toContain(String(entreTodas));
  });

  it('el camino que se cuenta es el del 13', () => {
    expect(camino(13)).toEqual([1, 3, 6, 13]);
    expect(enVanEmdeBoas(1, PISOS)).toEqual([1, 2, 3, 4, 8, 9, 5, 10, 11, 6, 12, 13, 7, 14, 15]);
  });
});
