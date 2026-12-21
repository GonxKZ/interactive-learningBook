import { describe, expect, it } from 'vitest';
import { comparar, compararVersiones, trocear } from './comparar.ts';

const letras = (texto: string): readonly string[] => Array.from(texto);

/** Escribe el resultado como una cadena: «=a» igual, «-b» quitada, «+c» añadida. */
const resumir = (antes: string, despues: string): string =>
  comparar(letras(antes), letras(despues))
    .map((cambio) => {
      switch (cambio.tipo) {
        case 'igual':
          return `=${antes[cambio.antes] ?? '?'}`;
        case 'quitada':
          return `-${antes[cambio.antes] ?? '?'}`;
        case 'anadida':
          return `+${despues[cambio.despues] ?? '?'}`;
      }
    })
    .join(' ');

describe('qué ha cambiado entre dos listas', () => {
  it('encuentra el camino más corto y pone lo quitado antes que lo añadido', () => {
    expect(resumir('abc', 'abc')).toBe('=a =b =c');
    expect(resumir('', 'ab')).toBe('+a +b');
    expect(resumir('ab', '')).toBe('-a -b');
    expect(resumir('abc', 'axc')).toBe('=a -b +x =c');
    expect(resumir('abcabba', 'cbabac')).toBe('-a -b =c +b =a =b -b =a +c');
  });
});

describe('los trozos en que se parte una línea para compararla', () => {
  it('separa palabras, espacios y cada signo, sin perder nada', () => {
    expect(trocear('    static int contador = 0;')).toEqual([
      '    ',
      'static',
      ' ',
      'int',
      ' ',
      'contador',
      ' ',
      '=',
      ' ',
      '0',
      ';',
    ]);
    expect(trocear('año->peña_2[i]')).toEqual(['año', '-', '>', 'peña_2', '[', 'i', ']']);
    expect(trocear('')).toEqual([]);
  });
});

describe('dos versiones de un trozo', () => {
  const linea = (numero: number, texto: string) => ({ numero, texto });

  it('marca dentro de una línea cambiada justo la palabra nueva', () => {
    const renglones = compararVersiones(
      [linea(4, 'int f(void) {'), linea(5, '    int contador = 0;'), linea(6, '}')],
      [linea(4, 'int f(void) {'), linea(5, '    static int contador = 0;'), linea(6, '}')],
    );
    expect(renglones.map((renglon) => renglon.tipo)).toEqual(['igual', 'quitada', 'anadida', 'igual']);
    expect(renglones[2]).toEqual({
      tipo: 'anadida',
      linea: linea(5, '    static int contador = 0;'),
      // El espacio que acompaña a la palabra nueva no se subraya.
      cambios: [{ desde: 4, hasta: 10 }],
    });
    expect(renglones[1]).toEqual({ tipo: 'quitada', linea: linea(5, '    int contador = 0;'), cambios: [] });
  });

  it('no marca palabras sueltas cuando la línea entera es otra', () => {
    const renglones = compararVersiones([linea(1, 'return x * 2;')], [linea(1, 'puts("hola, mundo");')]);
    expect(renglones).toEqual([
      { tipo: 'quitada', linea: linea(1, 'return x * 2;'), cambios: [] },
      { tipo: 'anadida', linea: linea(1, 'puts("hola, mundo");'), cambios: [] },
    ]);
  });

  it('empareja las líneas cambiadas en orden y deja sin pareja las que sobran', () => {
    const renglones = compararVersiones(
      [linea(1, 'a = 1;'), linea(2, 'b = 2;')],
      [linea(1, 'a = 10;'), linea(2, 'b = 20;'), linea(3, 'c = 30;')],
    );
    expect(renglones).toEqual([
      { tipo: 'quitada', linea: linea(1, 'a = 1;'), cambios: [{ desde: 4, hasta: 5 }] },
      { tipo: 'quitada', linea: linea(2, 'b = 2;'), cambios: [{ desde: 4, hasta: 5 }] },
      { tipo: 'anadida', linea: linea(1, 'a = 10;'), cambios: [{ desde: 4, hasta: 6 }] },
      { tipo: 'anadida', linea: linea(2, 'b = 20;'), cambios: [{ desde: 4, hasta: 6 }] },
      { tipo: 'anadida', linea: linea(3, 'c = 30;'), cambios: [] },
    ]);
  });
});
