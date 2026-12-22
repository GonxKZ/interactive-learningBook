import { describe, expect, it } from 'vitest';
import { leerConsulta } from './consulta.ts';
import { crearVocabulario } from './vocabulario.ts';

const FORMAS = ['swisstable', 'swiss', 'table', 'de', 'la', 'dela', 'memoria', 'virtual'];
const vocabulario = crearVocabulario(FORMAS);
const leer = (texto: string) => leerConsulta(texto, vocabulario);
const requeridas = (texto: string) => leer(texto).buscadas.map(({ requerida }) => requerida);
const juntas = (texto: string) =>
  leer(texto).juntas.map(({ primera, candidatas }) => [
    primera,
    [...candidatas.keys()].map((numero) => FORMAS[numero]),
  ]);

describe('leer lo que ha escrito el lector', () => {
  it('las palabras pequeñas pueden faltar, menos la última', () => {
    expect(requeridas('de la memoria')).toEqual([false, false, true]);
    expect(requeridas('memoria de')).toEqual([true, true]);
    expect(requeridas('memoria de ')).toEqual([true, true]);
  });

  it('si todas son pequeñas, hacen falta todas', () => {
    expect(requeridas('de la')).toEqual([true, true]);
  });

  it('la última sigue abierta mientras no haya nada detrás', () => {
    const cuantas = (texto: string) => leer(texto).buscadas.map(({ candidatas }) => candidatas.size);
    expect(cuantas('virt')).toEqual([1]);
    expect(cuantas('virt ')).toEqual([0]);
    expect(cuantas('virt virt')).toEqual([0, 1]);
  });

  it('dos palabras seguidas pueden ser una del libro, si las dos significan algo', () => {
    expect(juntas('mi swiss table')).toEqual([[1, ['swisstable']]]);
    expect(juntas('swiss tab')).toEqual([[0, ['swisstable']]]);
    expect(juntas('swiss tab ')).toEqual([]);
    expect(juntas('de la')).toEqual([]);
  });

  it('de un texto pegado se leen las primeras palabras', () => {
    expect(leer('memoria '.repeat(1000)).buscadas).toHaveLength(24);
  });
});
