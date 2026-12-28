import { describe, expect, it } from 'vitest';
import { BISIESTO, NOTA } from '#dominio/instrumentos/ins-mutantes-de-l/instrumento.ts';
import { mutantesDe } from '#dominio/instrumentos/ins-mutantes-de-l/mutantes.ts';
import { renglonesDe } from './codigo.ts';

const deLaFuncion = ({ fuente }: typeof NOTA, mutantes = mutantesDe({ ...NOTA, fuente })) =>
  renglonesDe(fuente, mutantes);

describe('la función, trozo a trozo', () => {
  it.each([BISIESTO, NOTA])('no pierde ni una letra de $nombre', (funcion) => {
    const renglones = renglonesDe(funcion.fuente, mutantesDe(funcion));
    const juntos = renglones.map(({ grupos }) => grupos.flat().map(({ texto }) => texto));
    const sinBlancos = (texto: string): string => texto.replaceAll(/\s/gu, '');
    expect(juntos.map((trozos) => sinBlancos(trozos.join('')))).toEqual(
      funcion.fuente.split('\n').map(sinBlancos),
    );
  });

  it('cada mutante sale una vez, en el sitio que cambia', () => {
    const mutantes = mutantesDe(BISIESTO);
    const suyos = renglonesDe(BISIESTO.fuente, mutantes)
      .flatMap(({ grupos }) => grupos.flat())
      .flatMap(({ texto, mutante }) => (mutante === undefined ? [] : [[mutante, texto]]));
    expect(suyos).toEqual(mutantes.map(({ habia }, lugar) => [lugar + 1, habia]));
  });

  it('parte el renglón delante de «y» y de «o»', () => {
    const [, cuerpo] = renglonesDe(BISIESTO.fuente, mutantesDe(BISIESTO));
    expect(cuerpo?.sangria).toBe(4);
    expect(cuerpo?.grupos.map((grupo) => grupo.map(({ texto }) => texto).join(' '))).toEqual([
      'devuelve a % 4 == 0',
      'y (a % 100 != 0',
      'o a % 400 == 0 );',
    ]);
  });

  it('sabe cuándo no hay espacio detrás', () => {
    const [, primero, , ultimo] = deLaFuncion(NOTA);
    expect(primero?.grupos.flat()).toEqual([
      { texto: 'si n' },
      { texto: '<', mutante: 1 },
      { texto: '0', mutante: 2 },
      { texto: '{ devuelve' },
      { texto: '0', mutante: 3, pegado: true },
      { texto: '; }' },
    ]);
    expect(ultimo?.grupos).toEqual([[{ texto: 'devuelve n;' }]]);
  });
});
