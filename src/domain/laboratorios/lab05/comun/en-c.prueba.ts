/** Lo que C no admite y C++ sí, y los tamaños que en C se deciden al ejecutar. Lo dicen también Clang y GCC. */
import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import { fraseDe, textoDe } from './frase.ts';
import type { Lenguaje } from './lexico.ts';
import { entender } from './significado.ts';

const leer = (texto: string, lenguaje: Lenguaje = 'c') => {
  const analisis = analizar(texto, lenguaje);
  const { declarados, errores } = entender(analisis);
  const ultimo = declarados.at(-1);
  return {
    frase: ultimo === undefined ? '' : textoDe(fraseDe(ultimo, analisis)),
    errores: errores.map(
      ({ desde, hasta, mensaje, regla }) =>
        `${regla ?? 'sintaxis'} «${texto.slice(desde, hasta)}» ${mensaje}`,
    ),
  };
};

describe('un nombre que no es un tipo', () => {
  it('si hay una estructura con ese nombre, falta la palabra `struct`', () => {
    expect(leer('struct particula; particula *p;').errores).toEqual([
      'sintaxis «particula» `particula` a secas no es un tipo. En C se escribe `struct particula`, o se le da nombre antes con `typedef struct particula particula;`.',
    ]);
    expect(leer('enum color { rojo }; color c;').errores.at(-1)).toContain('se escribe `enum color`');
  });

  it('si no la hay, se dice de dónde puede venir', () => {
    expect(leer('nullptr_t n;').errores).toEqual([
      'sintaxis «nullptr_t» `nullptr_t` no está declarado. Si es una estructura, en C se escribe `struct nullptr_t`. Si es de la biblioteca, su nombre llega con una cabecera.',
    ]);
  });

  it('en C++ basta con anunciar la clase', () => {
    expect(leer('particula *p;', 'cpp').errores.at(0)).toContain('`struct particula;`');
    expect(leer('struct particula; particula *p;', 'cpp').errores).toEqual([]);
  });

  it('uno que otro nombre ha tapado', () => {
    expect(leer('typedef int T; void f(int T, T x);').errores).toEqual([
      'sintaxis «T» `T` era un tipo, pero más adentro se ha declarado otra cosa con ese nombre y lo tapa.',
    ]);
  });
});

describe('un tamaño que se decide al ejecutar', () => {
  it('una variable `const` no es una constante de C, y una `constexpr` sí', () => {
    expect(leer('const int n = 3; int a[n];')).toEqual({
      frase:
        '`a` es un array de tamaño variable (`n`) de `int`. `n` es `const`, y para C eso no basta: el tamaño solo sería fijo con `constexpr`',
      errores: [],
    });
    expect(leer('constexpr int n = 3; int a[n];').frase).toBe('`a` es un array de 3 `int`');
    expect(leer('const int n = 3; int a[n];', 'cpp').frase).toBe('`a` es un array de 3 `int`');
    expect(leer('enum { n = 3 }; int a[n];').frase).toBe('`a` es un array de 3 `int`');
  });

  it.each([
    ['int n; int a[n];', '`a` es un array de tamaño variable (`n`) de `int`'],
    ['int n; int a[n + 1][2];', '`a` es un array de tamaño variable (`n + 1`) de arrays de 2 `int`'],
    ['int f(void); int a[f()];', '`a` es un array de tamaño variable (`f()`) de `int`'],
    ['int n; int (*a)[n];', '`a` es un puntero a un array de tamaño variable (`n`) de `int`'],
    ['int n; int a[n] = {};', '`a` es un array de tamaño variable (`n`) de `int`'],
    ['int n; static int (*a)[n];', '`a` es un puntero a un array de tamaño variable (`n`) de `int`'],
    // `N` puede ser una macro: no se dice que varíe
    ['int a[N];', '`a` es un array de `N` `int`'],
    ['int a[sizeof(struct S)];', '`a` es un array de `sizeof(struct S)` `int`'],
    ['int a[sizeof(int)];', '`a` es un array de 4 `int`'],
    ['int b[3]; int a[sizeof b / sizeof b[0]];', '`a` es un array de 3 `int`'],
    ['int a[(int)3];', '`a` es un array de 3 `int`'],
    ['int a[alignof(long)];', '`a` es un array de 8 `int`'],
    [
      'void f(int n, int a[n][n]);',
      '`f` es una función que recibe un `int` y un puntero (escrito `[n]`) a un array de tamaño variable (`n`) de `int`, y no devuelve nada',
    ],
  ])('%s', (texto, frase) => {
    expect(leer(texto)).toEqual({ frase, errores: [] });
  });

  it.each([
    ['int n; static int a[n];', '§6.7.7.3 ¶2', 'a'],
    ['int n; static int a[3][n];', '§6.7.7.3 ¶2', 'a'],
    ['int n; extern int a[n];', '§6.7.7.3 ¶2', 'a'],
    ['int n; constexpr int (*a)[n] = {};', '§6.7.2 ¶5', 'a'],
    ['int n; extern int (*a)[n];', '§6.7.7.3 ¶2', 'a'],
    ['int n; int (*a(void))[n];', '§6.7.7.3 ¶2', 'a'],
    ['int n; struct S { int a[n]; };', '§6.7.3.2 ¶11', 'a'],
    ['int n; constexpr int a[n] = {};', '§6.7.2 ¶5', 'a'],
    ['int n; int a[n] = {1, 2};', '§6.7.11 ¶4', '= {1, 2}'],
  ])('no vale en %s', (texto, regla, sitio) => {
    const { errores } = leer(texto);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatch(`${regla} «${sitio}»`);
  });
});

describe('lo que va entre los corchetes de un parámetro', () => {
  it.each([
    'void f(int a[static 3]);',
    'void f(int a[const 3]);',
    'void f(int n, int a[*]);',
    'void f(int n, int (*a)[*]);',
    'void f(int n, int a[*][*]);',
    'void f(int (a)[static 3]);',
    'void f(int n, int a[n]) { }',
    // el `[*]` es de la función a la que apunta `g`, que aquí solo se anuncia
    'void f(void (*g)(int n, int a[*])) { }',
  ])('%s', (texto) => {
    expect(leer(texto).errores).toEqual([]);
  });

  it.each([
    ['int a[static 3];', '§6.7.7.3 ¶1 «[static 3]»'],
    ['int a[const 3];', '§6.7.7.3 ¶1 «[const 3]»'],
    ['void f(int a[3][static 4]);', '§6.7.7.3 ¶1 «[static 4]»'],
    ['void f(int (*a)[static 4]);', '§6.7.7.3 ¶1 «[static 4]»'],
    ['int a[*];', '§6.7.7.3 ¶4 «[*]»'],
    ['typedef int A[*];', '§6.7.7.3 ¶4 «[*]»'],
    ['void f(int a[static *]);', 'sintaxis «*»'],
    ['void f(int a[static]);', 'sintaxis «]»'],
    ['void f(int n, int a[*]) { }', '§6.7.7.3 ¶4 «[*]»'],
    ['void f(int n, int (*a)[*]) { }', '§6.7.7.3 ¶4 «[*]»'],
  ])('no vale en %s', (texto, dice) => {
    const { errores } = leer(texto);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain(dice);
  });

  it('en C++ es de otro lenguaje', () => {
    expect(leer('void f(int a[static 3]);', 'cpp').errores).toEqual([
      'sintaxis «static» `static` entre los corchetes es de C. En C++ ahí solo va el tamaño.',
    ]);
  });
});

describe('`auto` en C', () => {
  it.each([
    ['auto int x = 3;', '`x` es un `int`'],
    ['int auto x = 3;', '`x` es un `int`'],
    ['auto const int x = 3;', '`x` es un `const int`'],
    ['auto int *p, a[3];', '`a` es un array de 3 `int`'],
    ['struct T { int z; }; auto struct T y;', '`y` es un `struct T`'],
    ['typedef int Lado; auto Lado y;', '`y` es un `Lado`'],
    ['auto x = 3;', '`x` es algo de tipo deducido (`auto`)'],
    ['typedef int Lado; auto Lado = 3;', '`Lado` es algo de tipo deducido (`auto`)'],
  ])('%s', (texto, frase) => {
    expect(leer(texto)).toEqual({ frase, errores: [] });
  });

  it.each([
    ['static auto int x = 3;', '§6.7.2 ¶4 «x» `auto` y `static` no van juntos'],
    ['auto register int x = 3;', '§6.7.2 ¶4 «x» `auto` y `register`'],
    ['auto int f(void);', '§6.7.2 ¶4 «f» `auto`, con el tipo escrito, solo dice algo de una variable'],
    ['struct R { auto int x; };', '§6.7.3.2 ¶1 «x» `auto`, con el tipo escrito'],
    ['void g(auto int x);', '§6.7.7.4 ¶2 «auto» `auto` no va en un parámetro'],
  ])('no vale en %s', (texto, dice) => {
    const { errores } = leer(texto);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain(dice);
  });

  it('en C++ sigue siendo un tipo por deducir', () => {
    expect(leer('auto int x = 3;', 'cpp').errores).toHaveLength(1);
  });
});

describe('lo que C no tiene', () => {
  it.each([
    ['struct S { };', '§6.7.3.2 ¶1 «struct S { }»'],
    ['union U { };', '§6.7.3.2 ¶1 «union U { }»'],
    ['typedef int T; struct S { const T; };', 'sintaxis «;»'],
    ['int S::*p;', 'sintaxis «::» `::` es de C++'],
    ['int operator+(int, int);', 'sintaxis «operator» `operator` es de C++'],
    ['enum E { };', '§6.7.3.3 ¶1 «enum E { }»'],
    ['struct S { struct S s; };', '§6.7.3.2 ¶3 «s»'],
    ['struct T; struct S { struct T t; };', '§6.7.3.2 ¶3 «t»'],
    ['struct S { void v; };', '§6.7.3.2 ¶3 «v»'],
    ['int x(3);', 'sintaxis'],
    ['void f(int x = 3);', 'valor por omisión'],
    ['struct S { int f(void); };', '§6.7.3.2 ¶3 «f»'],
    ['struct S { static int x; };', '`static`'],
    ['struct S { int x = 3; };', '§6.7.3.2 ¶1 «= 3»'],
    ['extern "C" int x;', '`extern "C"` es de C++'],
    ['auto *x = "hola";', '§6.7.10 ¶2 «x»'],
    ['auto x = {3};', '§6.7.10 ¶2 «= {3}»'],
    ['int f(void)[3];', 'Puede devolver un puntero a uno'],
    ['void f(static int x);', '§6.7.7.4 ¶2 «static»'],
    ['typedef int F(int); struct S { F f; };', '§6.7.3.2 ¶3 «f»'],
    ['int a[] = {[0 ... 3] = 1};', 'sintaxis «...»'],
  ])('%s', (texto, dice) => {
    const { errores } = leer(texto);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain(dice);
  });

  it('un puntero a una función dentro de una estructura sí', () => {
    expect(leer('struct S { int (*f)(void); };').errores).toEqual([]);
    expect(leer('auto x = 3;').errores).toEqual([]);
  });
});

describe('los nombres de una estructura', () => {
  it('sus miembros no tapan a los de fuera, y en C++ sí', () => {
    const texto = 'typedef int T; struct S { int T; T otro; };';
    expect(leer(texto).errores).toEqual([]);
    expect(leer(texto, 'cpp').errores).toHaveLength(1);
    expect(leer('typedef int T; struct S { unsigned T : 4; const T : 3; T r : 2; };')).toEqual({
      frase: '`r` es un `T` que ocupa 2 bits',
      errores: [],
    });
  });

  it('lo que se define dentro se ve fuera', () => {
    expect(leer('struct S { enum { a = 2 } e; struct D { int n; } d; }; struct D x[a];')).toEqual({
      frase: '`x` es un array de 2 `struct D`',
      errores: [],
    });
  });
});

describe('una clase dentro de sí misma', () => {
  it.each(['c', 'cpp'] as const)('no cabe, y un puntero a ella sí, en %s', (lenguaje) => {
    const { errores } = leer('struct S { struct S s; };', lenguaje);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain('Lo que cabe es un puntero');
    expect(leer('struct S { struct S *s; }; struct S t[2];', lenguaje).errores).toEqual([]);
  });

  it('una de dentro de otra no se confunde con la de fuera que se llama igual', () => {
    const { frase, errores } = leer('struct D; struct P { struct D { int n; } d; }; D s;', 'cpp');
    expect(frase).toBe('`s` es un `D`');
    expect(errores).toEqual([
      '[basic.def] ¶5 «s» `D` solo está anunciado: sin su definición no se sabe cuánto ocupa `s`.',
    ]);
  });

  it('en C++ puede ser estática, y un alias suyo sirve cuando la clase acaba', () => {
    expect(
      leer('struct S { static S s; static int v[]; using Yo = S; }; S::Yo t; S::Yo u[2];', 'cpp').errores,
    ).toEqual([]);
  });
});

describe('un array sin tamaño dentro de una estructura', () => {
  it('solo el último, y con otro delante', () => {
    expect(leer('struct S { int n; int datos[]; };').errores).toEqual([]);
    expect(leer('struct S { int datos[]; int n; };').errores.at(0)).toContain('§6.7.3.2 ¶3 «datos[]»');
    expect(leer('struct S { int datos[]; };').errores.at(0)).toContain('hace falta otro miembro delante');
    expect(leer('union S { int n; int datos[]; };').errores).toHaveLength(1);
  });

  it('una estructura así no se puede repetir ni meter en otra', () => {
    expect(leer('struct S { int n; int datos[]; }; struct S a[2];').errores).toHaveLength(1);
    expect(leer('struct S { int n; int datos[]; }; struct T { struct S s; int m; };').errores).toHaveLength(
      1,
    );
    expect(leer('struct S { int n; int datos[]; }; extern struct S *p;').errores).toEqual([]);
  });
});

describe('los campos de bits', () => {
  it.each([
    ['struct S { int a : 3; };', '`a` es un `int` que ocupa 3 bits'],
    ['struct S { unsigned a : 1, : 0, b : 4; };', '`b` es un `unsigned int` que ocupa 4 bits'],
    ['struct S { bool a : 1; };', '`a` es un `bool` que ocupa 1 bit'],
    ['struct S { int a : N; };', '`a` es un `int` que ocupa `N` bits'],
  ])('%s', (texto, frase) => {
    expect(leer(texto)).toEqual({ frase, errores: [] });
  });

  it.each([
    ['struct S { int a : 33; };', 'Pide 33 bits y un `int` tiene 32.'],
    ['struct S { bool a : 2; };', 'Pide 2 bits y un `bool` tiene 1.'],
    ['struct S { int a : 0; };', 'Con 0 bits'],
    ['struct S { int a : -1; };', 'menos de cero bits'],
    ['struct S { double a : 3; };', 'guarda un entero'],
    ['struct S { int *a : 3; };', 'guarda un entero'],
  ])('%s no vale', (texto, dice) => {
    const { errores } = leer(texto);
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain(dice);
  });

  it('en C++ pueden pedirse de más, y tener valor inicial', () => {
    expect(leer('struct S { int a : 40; int b : 3 = 1; };', 'cpp')).toEqual({
      frase: '`b` es un `int` que ocupa 3 bits',
      errores: [],
    });
  });

  it('si no lleva nombre, en C++ no se califica', () => {
    expect(leer('struct S { int a; const int : 2; };').errores).toEqual([]);
    expect(leer('struct S { int a; const int : 2; const int b : 2; int : 3; };', 'cpp').errores).toEqual([
      '[class.bit] ¶2 «2» Un campo de bits sin nombre solo deja sitio: nadie lo lee ni lo cambia, y en C++ no puede llevar `const`.',
    ]);
  });
});

describe('los calificadores repetidos', () => {
  it('en C no pasa nada, y en C++ es un error', () => {
    for (const texto of [
      'extern int *const const p;',
      'extern const const int x;',
      'extern const int const x;',
    ]) {
      expect(leer(texto).errores).toEqual([]);
      const [error = ''] = leer(texto, 'cpp').errores;
      expect(error).toContain('sintaxis «const»');
      expect(error).toContain('cada calificador va una vez como mucho');
    }
  });

  it('en C++ el que llega por un alias no cuenta', () => {
    expect(leer('using C = const int; extern const C x;', 'cpp').errores).toEqual([]);
  });
});

describe('el tamaño de un array es un entero', () => {
  it.each(['int a[3.0];', 'double d; int a[d];', 'int *p; int a[p];', 'int a["x"];'])('%s', (texto) => {
    for (const lenguaje of ['c', 'cpp'] as const) {
      const { errores } = leer(texto, lenguaje);
      expect(errores).toHaveLength(1);
      expect(errores[0]).toContain('no es un entero');
    }
  });

  it('un entero de bits contados con signo necesita dos', () => {
    expect(leer('signed _BitInt(1) x;').errores).toHaveLength(1);
    expect(leer('_BitInt(1) x;').errores).toHaveLength(1);
    expect(leer('unsigned _BitInt(1) x;').errores).toEqual([]);
    expect(leer('unsigned _BitInt(0) x;').errores).toHaveLength(1);
    expect(leer('_BitInt(2) x;').errores).toEqual([]);
  });
});
