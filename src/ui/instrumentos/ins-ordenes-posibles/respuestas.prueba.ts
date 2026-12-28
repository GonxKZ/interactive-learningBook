import { describe, expect, it } from 'vitest';
import type { Configuracion } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import { buscar, empezar, evaluar } from '#dominio/instrumentos/ins-ordenes-posibles/ordenes.ts';
import { respuestasDe } from './respuestas.ts';

const hacer = (configuracion: Configuracion, ...cuales: readonly string[]) =>
  cuales.reduce((estado, cual) => {
    const una = buscar(configuracion, cual);
    return una === undefined ? estado : evaluar(estado, una).estado;
  }, empezar(configuracion));

const DOS = { expresion: 'dos-incrementos', edicion: 'cpp17' } as const;
const enCorto = (configuracion: Configuracion, ...cuales: readonly string[]) =>
  respuestasDe(hacer(configuracion, ...cuales)).map(
    ({ texto, como, compiladores }) => [texto, como, compiladores.join(' ')] as const,
  );

describe('las respuestas', () => {
  it('cada paso descarta las que ya no pueden salir', () => {
    expect(enCorto(DOS)).toEqual([
      ['2 3', 'puede', 'Clang'],
      ['3 2', 'puede', ''],
      ['3 3', 'fuera', 'GCC'],
    ]);
    expect(enCorto(DOS, 'sube-2').map(([texto, como]) => `${texto} ${como}`)).toEqual([
      '2 3 ya-no',
      '3 2 puede',
      '3 3 fuera',
    ]);
  });

  it('al acabar, una es la que ha salido', () => {
    expect(enCorto(DOS, 'sube-1', 'pasa-1', 'sube-2', 'pasa-2', 'ver').map(([, como]) => como)).toEqual([
      'sale',
      'ya-no',
      'fuera',
    ]);
  });

  it('con comportamiento indefinido, además puede pasar cualquier otra cosa', () => {
    expect(enCorto({ ...DOS, edicion: 'cpp14' })).toEqual([
      ['2 3', 'puede', 'Clang'],
      ['3 2', 'puede', ''],
      ['3 3', 'puede', 'GCC'],
      ['cualquier otra', 'indefinido', ''],
    ]);
  });

  it('si los dos compiladores coinciden, van juntos', () => {
    expect(enCorto({ expresion: 'suma-numeros', edicion: 'cpp17' })).toEqual([
      ['a b', 'puede', 'GCC Clang'],
      ['b a', 'puede', ''],
    ]);
  });
});
