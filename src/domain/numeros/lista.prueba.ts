import { describe, expect, it } from 'vitest';
import { leerLista } from './lista.ts';
import { racional } from './racional.ts';

const DE_DOS_A_CUATRO = { minimo: 2, maximo: 4 } as const;

describe('una lista de números escrita a mano', () => {
  it('se separa con punto y coma o con saltos de línea, y los huecos no cuentan', () => {
    expect(leerLista(' 1; 0,5 ;\n−3;; ', DE_DOS_A_CUATRO)).toEqual({
      valores: [racional(1n), racional(1n, 2n), racional(-3n)],
    });
  });

  it('dice qué trozo no se entiende', () => {
    expect(leerLista('1; dos; 3', DE_DOS_A_CUATRO)).toEqual({
      fallo:
        'No se puede leer «dos» como un número. Separa los números con punto y coma, como en 1; 0,5; −3.',
    });
  });

  it.each(['', '7', '1;2;3;4;5'])('«%s» no tiene la cantidad que hace falta', (texto) => {
    expect(leerLista(texto, DE_DOS_A_CUATRO)).toEqual({
      fallo: 'Escribe entre 2 y 4 números, separados con punto y coma.',
    });
  });

  it.each(['1;2', '1;2;3;4'])('«%s» está en el límite y vale', (texto) => {
    expect(leerLista(texto, DE_DOS_A_CUATRO)).toHaveProperty('valores');
  });
});
