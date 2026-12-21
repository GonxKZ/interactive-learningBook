import { describe, expect, it } from 'vitest';
import { lineaYColumna, tokenizar } from './lexico.ts';

const clasesYTextos = (texto: string, lenguaje: 'c' | 'cpp' = 'cpp') =>
  tokenizar(texto, lenguaje).simbolos.map(({ clase, texto: suyo }) => `${clase}:${suyo}`);

describe('el análisis léxico', () => {
  it('parte una declaración en símbolos con su posición en el texto', () => {
    const { simbolos, errores } = tokenizar('int *p;', 'cpp');
    expect(errores).toEqual([]);
    expect(simbolos).toEqual([
      { clase: 'palabra', texto: 'int', desde: 0, hasta: 3 },
      { clase: 'signo', texto: '*', desde: 4, hasta: 5 },
      { clase: 'identificador', texto: 'p', desde: 5, hasta: 6 },
      { clase: 'signo', texto: ';', desde: 6, hasta: 7 },
      { clase: 'fin', texto: '', desde: 7, hasta: 7 },
    ]);
  });

  it('toma siempre el signo más largo que encaja', () => {
    expect(clasesYTextos('a->b ...c ::d &&e >>=f <=>g .*h ->*i')).toEqual([
      'identificador:a',
      'signo:->',
      'identificador:b',
      'signo:...',
      'identificador:c',
      'signo:::',
      'identificador:d',
      'signo:&&',
      'identificador:e',
      'signo:>>=',
      'identificador:f',
      'signo:<=>',
      'identificador:g',
      'signo:.*',
      'identificador:h',
      'signo:->*',
      'identificador:i',
      'fin:',
    ]);
  });

  it('salta los blancos y los comentarios de los dos estilos', () => {
    expect(clasesYTextos('const /* nada */ int\n\tx; // hasta el final\n')).toEqual([
      'palabra:const',
      'palabra:int',
      'identificador:x',
      'signo:;',
      'fin:',
    ]);
  });

  it('reconoce números enteros y reales en todas sus formas', () => {
    expect(clasesYTextos("3 0x1F 0b101 017 1'000 3u 10ul 2.5 .5 1e3 1.5f 0x1p3")).toEqual([
      'numero:3',
      'numero:0x1F',
      'numero:0b101',
      'numero:017',
      "numero:1'000",
      'numero:3u',
      'numero:10ul',
      'numero:2.5',
      'numero:.5',
      'numero:1e3',
      'numero:1.5f',
      'numero:0x1p3',
      'fin:',
    ]);
  });

  it('reconoce cadenas y caracteres con sus escapes y sus prefijos', () => {
    expect(clasesYTextos(String.raw`"hola\"" 'a' '\n' u8"x" L'y'`)).toEqual([
      String.raw`cadena:"hola\""`,
      "caracter:'a'",
      String.raw`caracter:'\n'`,
      'cadena:u8"x"',
      "caracter:L'y'",
      'fin:',
    ]);
  });

  it('las palabras reservadas dependen del lenguaje', () => {
    expect(clasesYTextos('class restrict this', 'cpp')).toEqual([
      'palabra:class',
      'identificador:restrict',
      'palabra:this',
      'fin:',
    ]);
    expect(clasesYTextos('class restrict this', 'c')).toEqual([
      'identificador:class',
      'palabra:restrict',
      'identificador:this',
      'fin:',
    ]);
  });

  it('señala un carácter que no pertenece al lenguaje y sigue leyendo', () => {
    const { simbolos, errores } = tokenizar('int @x;', 'cpp');
    expect(errores).toEqual([
      { mensaje: 'El carácter «@» no forma parte de C ni de C++.', desde: 4, hasta: 5 },
    ]);
    expect(simbolos.map(({ texto }) => texto)).toEqual(['int', 'x', ';', '']);
  });

  it('explica que las directivas del preprocesador no se analizan', () => {
    const { simbolos, errores } = tokenizar('#define N 3\nint a[N];', 'c');
    expect(errores).toEqual([
      {
        mensaje:
          'Las líneas que empiezan por «#» son del preprocesador, que actúa antes que el compilador: aquí no se leen.',
        desde: 0,
        hasta: 11,
      },
    ]);
    expect(simbolos.map(({ texto }) => texto)).toEqual(['int', 'a', '[', 'N', ']', ';', '']);
  });

  it('señala las cadenas, los caracteres y los comentarios que no se cierran', () => {
    expect(tokenizar('char *s = "hola;', 'c').errores).toEqual([
      { mensaje: 'Esta cadena no se cierra: falta la comilla doble final.', desde: 10, hasta: 16 },
    ]);
    expect(tokenizar("char c = 'a;", 'c').errores).toEqual([
      { mensaje: 'Este carácter no se cierra: falta la comilla simple final.', desde: 9, hasta: 12 },
    ]);
    expect(tokenizar('int x; /* sin fin', 'c').errores).toEqual([
      { mensaje: 'Este comentario no se cierra: falta «*/».', desde: 7, hasta: 17 },
    ]);
  });

  it('cuenta líneas y columnas desde 1', () => {
    const texto = 'int a;\nint *b;';
    expect(lineaYColumna(texto, 0)).toEqual({ linea: 1, columna: 1 });
    expect(lineaYColumna(texto, 11)).toEqual({ linea: 2, columna: 5 });
    expect(lineaYColumna(texto, texto.length)).toEqual({ linea: 2, columna: 8 });
  });
});
