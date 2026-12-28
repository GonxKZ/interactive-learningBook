import { describe, expect, it } from 'vitest';
import { SIGNOS, TIPOS } from './estado.ts';
import type { Edicion, IdExpresion, Signo } from './estado.ts';
import { EXPRESIONES } from './expresiones.ts';
import { choques, resultadosDe } from './ordenes.ts';

const salidas = (expresion: IdExpresion, edicion: Edicion): readonly string[] =>
  resultadosDe({ expresion, edicion }).map(({ salida }) => salida);
const cuantos = (expresion: IdExpresion, edicion: Edicion): readonly number[] =>
  resultadosDe({ expresion, edicion }).map(({ ordenes }) => ordenes);

describe('lo que puede salir de cada línea', () => {
  it('leer una variable y llamar a quien la cambia da dos respuestas, en las dos ediciones', () => {
    expect(salidas('puntos', 'cpp14')).toEqual(['101', '110']);
    expect(salidas('puntos', 'cpp17')).toEqual(['101', '110']);
  });

  it('con cada argumento de una pieza, dos incrementos dan 2 3 o 3 2, y sueltos también 3 3', () => {
    expect(salidas('dos-incrementos', 'cpp17')).toEqual(['2 3', '3 2']);
    expect(salidas('dos-incrementos', 'cpp14')).toEqual(['2 3', '3 2', '3 3']);
    // De los seis órdenes que hay, cuatro mezclan los dos argumentos.
    expect(cuantos('dos-incrementos', 'cpp14')).toEqual([1, 1, 4]);
    expect(cuantos('dos-incrementos', 'cpp17')).toEqual([1, 1]);
  });

  it('desde C++17, lo que se guarda en una casilla se calcula antes de crearla', () => {
    expect(salidas('casilla', 'cpp17')).toEqual(['{0: 0}']);
    expect(salidas('casilla', 'cpp14')).toEqual(['{0: 0}', '{0: 1}']);
  });

  it('desde C++17 no se puede lanzar una excepción entre pedir un objeto y dárselo a su dueño', () => {
    expect(salidas('dos-recursos', 'cpp17')).toEqual(['no se pierde nada']);
    expect(salidas('dos-recursos', 'cpp14')).toEqual(['no se pierde nada', 'se pierde el A']);
  });

  it('tres llamadas se hacen en cualquiera de los seis órdenes, y la cuenta da siempre lo mismo', () => {
    const todas = resultadosDe({ expresion: 'tres-llamadas', edicion: 'cpp17' });
    expect(todas.map(({ salida }) => salida)).toEqual([
      'a b c = 14',
      'a c b = 14',
      'b a c = 14',
      'b c a = 14',
      'c a b = 14',
      'c b a = 14',
    ]);
    // Si `a` va la última, se puede multiplicar antes de llamarla o después.
    expect(todas.map(({ ordenes }) => ordenes)).toEqual([1, 1, 1, 2, 1, 2]);
  });
});

describe('dos llamadas y lo que las une', () => {
  const LOS_DOS = ['a b', 'b a'];
  const DE_IDA = ['a b'];
  const DE_VUELTA = ['b a'];

  it.each<[Signo, readonly string[]]>([
    ['suma', LOS_DOS],
    ['argumentos', LOS_DOS],
    ['desplaza', DE_IDA],
    ['asigna', DE_VUELTA],
    ['y', DE_IDA],
    ['coma', DE_IDA],
  ])('desde C++17, con «%s» da igual que sean números o una clase', (signo, permitidas) => {
    for (const tipo of TIPOS) expect(salidas(`${signo}-${tipo}`, 'cpp17'), tipo).toEqual(permitidas);
  });

  it('hasta C++14, solo `&&` y la coma tienen orden, y se pierde si son de una clase', () => {
    for (const signo of SIGNOS) {
      const loTiene = signo === 'y' || signo === 'coma';
      expect(salidas(`${signo}-numeros`, 'cpp14'), signo).toEqual(loTiene ? DE_IDA : LOS_DOS);
      expect(salidas(`${signo}-clase`, 'cpp14'), signo).toEqual(LOS_DOS);
    }
  });
});

describe('las que se pisan', () => {
  it('dos cambios de la misma variable sin orden entre ellos chocan', () => {
    expect(choques({ expresion: 'dos-incrementos', edicion: 'cpp14' })).toEqual([
      { una: 'sube-1', otra: 'sube-2', variable: 'i' },
      { una: 'sube-1', otra: 'pasa-2', variable: 'i' },
      { una: 'pasa-1', otra: 'sube-2', variable: 'i' },
    ]);
  });

  it('si cada argumento va entero, uno acaba antes que el otro y ya no chocan', () => {
    expect(choques({ expresion: 'dos-incrementos', edicion: 'cpp17' })).toEqual([]);
  });

  it('una llamada no se mezcla con nada, así que nunca choca', () => {
    for (const expresion of ['puntos', 'casilla', 'dos-recursos', 'tres-llamadas'] as const) {
      for (const edicion of ['cpp14', 'cpp17'] as const) expect(choques({ expresion, edicion })).toEqual([]);
    }
  });
});

describe('las líneas', () => {
  it.each(Object.entries(EXPRESIONES))('cada trozo de %s está donde dice', (_, { linea, evaluaciones }) => {
    for (const { trozo, de } of evaluaciones) {
      const lugar = linea.indexOf(trozo);
      expect(lugar, trozo).toBeGreaterThanOrEqual(0);
      expect(linea.slice(de, de + trozo.length)).toBe(trozo);
    }
  });

  it.each(Object.entries(EXPRESIONES))(
    'en %s nadie espera a alguien que no existe',
    (_, { evaluaciones }) => {
      const suyas = new Set(evaluaciones.map(({ id }) => id));
      expect(suyas.size).toBe(evaluaciones.length);
      for (const { tras, trasDesde17 = [] } of evaluaciones) {
        for (const otra of [...tras, ...trasDesde17]) expect(suyas.has(otra), otra).toBe(true);
      }
    },
  );
});
