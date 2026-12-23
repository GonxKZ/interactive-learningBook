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

  // N4950 [lex.key], tabla 5, y N3220 §6.4.2 ¶1.
  const DE_LOS_DOS = `alignas alignof auto bool break case char const constexpr continue default do double
    else enum extern false float for goto if inline int long nullptr register return short signed sizeof
    static static_assert struct switch thread_local true typedef union unsigned void volatile while`;
  const SOLO_DE_C = `restrict typeof typeof_unqual _Alignas _Alignof _Atomic _BitInt _Bool _Complex
    _Decimal32 _Decimal64 _Decimal128 _Generic _Imaginary _Noreturn _Static_assert _Thread_local`;
  const SOLO_DE_CPP = `asm catch char8_t char16_t char32_t class concept consteval constinit const_cast
    co_await co_return co_yield decltype delete dynamic_cast explicit export friend mutable namespace new
    noexcept operator private protected public reinterpret_cast requires static_cast template this throw
    try typeid typename using virtual wchar_t`;
  it.each([
    ['los dos', DE_LOS_DOS, 'palabra', 'palabra'],
    ['C', SOLO_DE_C, 'palabra', 'identificador'],
    ['C++', SOLO_DE_CPP, 'identificador', 'palabra'],
  ])('las palabras reservadas de %s, una por una', (_, lista, enC, enCpp) => {
    for (const palabra of lista.split(/\s+/u)) {
      expect(clasesYTextos(palabra, 'c')).toEqual([`${enC}:${palabra}`, 'fin:']);
      expect(clasesYTextos(palabra, 'cpp')).toEqual([`${enCpp}:${palabra}`, 'fin:']);
    }
  });

  it('un nombre puede llevar letras de cualquier alfabeto, y no empezar por una cifra', () => {
    expect(clasesYTextos('ñandú 变量 𝒳 _a1 a·b')).toEqual([
      'identificador:ñandú',
      'identificador:变量',
      'identificador:𝒳',
      'identificador:_a1',
      'identificador:a·b',
      'fin:',
    ]);
    expect(tokenizar('😀x', 'cpp')).toEqual({
      simbolos: [
        { clase: 'identificador', texto: 'x', desde: 2, hasta: 3 },
        { clase: 'fin', texto: '', desde: 3, hasta: 3 },
      ],
      errores: [{ mensaje: 'El carácter «😀» no forma parte de C ni de C++.', desde: 0, hasta: 2 }],
    });
  });

  it('un signo pegado a un número solo es suyo si es de su exponente', () => {
    expect(clasesYTextos('1e+3 1E-3 0x1p-2 0x1P+2 1.5e3')).toEqual([
      'numero:1e+3',
      'numero:1E-3',
      'numero:0x1p-2',
      'numero:0x1P+2',
      'numero:1.5e3',
      'fin:',
    ]);
    expect(clasesYTextos("1+2-3'4")).toEqual([
      'numero:1',
      'signo:+',
      'numero:2',
      'signo:-',
      "numero:3'4",
      'fin:',
    ]);
  });

  it('dice qué tiene de malo un número', () => {
    expect(tokenizar('int a = 08;', 'cpp').errores).toEqual([
      {
        mensaje: '`08` empieza por 0, así que está en octal, y en octal solo hay cifras del 0 al 7.',
        desde: 8,
        hasta: 10,
      },
    ]);
    expect(tokenizar('12ab', 'c').errores).toEqual([
      { mensaje: '`12ab` no es un número: detrás de `12` no puede ir `ab`.', desde: 0, hasta: 4 },
    ]);
    expect(tokenizar('1.5e', 'c').errores[0]?.mensaje).toBe(
      '`1.5e` no es un número: detrás de `1.5` no puede ir `e`.',
    );
  });

  it('un comentario no se cierra con el asterisco que lo abre, y `#` solo abre línea si es lo primero', () => {
    expect(clasesYTextos('a /*/ b */ c')).toEqual(['identificador:a', 'identificador:c', 'fin:']);
    expect(clasesYTextos('a # b')).toEqual(['identificador:a', 'signo:#', 'identificador:b', 'fin:']);
    expect(clasesYTextos('a;\n  # b\nc')).toEqual(['identificador:a', 'signo:;', 'identificador:c', 'fin:']);
    expect(clasesYTextos('#')).toEqual(['fin:']);
  });

  it('una cadena sin cerrar llega hasta el final de su línea, y lo demás se lee', () => {
    const { simbolos, errores } = tokenizar('"a\nint "b"', 'c');
    expect(errores.map(({ desde, hasta }) => [desde, hasta])).toEqual([[0, 2]]);
    expect(simbolos.map(({ texto }) => texto)).toEqual(['int', '"b"', '']);
    expect(tokenizar('"a\\', 'c').errores).toHaveLength(1);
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
        limite: true,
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
