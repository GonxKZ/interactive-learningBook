import { describe, expect, it } from 'vitest';
import { primeraALaVista } from './filas.ts';

describe('por qué fila empieza lo que se ve', () => {
  const filas = [5, 76, 147];
  const alto = 66;
  const alMirarCadaUna = (cabe: number): readonly number[] =>
    filas.map((desde) => primeraALaVista(filas, { desde, hasta: desde + alto }, cabe));

  it('delante van las que quepan, y ninguna partida', () => {
    expect(alMirarCadaUna(300)).toEqual([5, 5, 5]);
    expect(alMirarCadaUna(140)).toEqual([5, 5, 76]);
    expect(alMirarCadaUna(100)).toEqual([5, 76, 147]);
  });

  it('la que no cabe entera se ve desde su principio', () => {
    expect(alMirarCadaUna(40)).toEqual(filas);
  });
});
