import { describe, expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import type { Lenguaje } from './lexico.ts';
import { largoDeCadena } from './inicializar.ts';
import { entender, valorDeLiteral } from './significado.ts';
import { escribirTipo } from './tipos.ts';

/** Cada nombre con lo que es y su tipo, escrito como lo cita Clang. */
function tipos(texto: string, lenguaje: Lenguaje = 'cpp'): string[] {
  const { declarados, errores } = entender(analizar(texto, lenguaje));
  expect(errores).toEqual([]);
  return declarados.map(({ nombre, que, lectura }) => {
    const { tipo } = lectura;
    return `${que} ${nombre}: ${tipo === null ? '?' : escribirTipo(tipo, '', { lenguaje, comoSeEscribio: true })}`;
  });
}

/** Los errores, cada uno con el párrafo que lo prohíbe, el trozo que señala y lo que dice. */
function errores(texto: string, lenguaje: Lenguaje = 'cpp'): string[] {
  return entender(analizar(texto, lenguaje)).errores.map(
    ({ regla, desde, hasta, mensaje }) => `${regla ?? 'sintaxis'} «${texto.slice(desde, hasta)}» ${mensaje}`,
  );
}

describe('el tipo de cada nombre', () => {
  it('lee las capas del nombre hacia fuera', () => {
    expect(tipos('int *p; int *a[3]; int (*b)[3]; int* m[2][3];')).toEqual([
      'variable p: int *',
      'variable a: int *[3]',
      'variable b: int (*)[3]',
      'variable m: int *[2][3]',
    ]);
    expect(tipos('int const* (*crear(int))(double);')).toEqual([
      'funcion crear: const int *(*(int))(double)',
    ]);
    expect(tipos('void (*signal(int sig, void (*func)(int)))(int);')).toEqual([
      'funcion signal: void (*(int, void (*)(int)))(int)',
    ]);
  });

  it('pone cada calificador en su capa', () => {
    expect(tipos('extern const int *p, *const q; extern int const volatile r;')).toEqual([
      'variable p: const int *',
      'variable q: const int *const',
      'variable r: const volatile int',
    ]);
  });

  it('reúne las palabras de un tipo fundamental en cualquier orden', () => {
    expect(tipos('long int unsigned long a; short b; unsigned c; signed char d; double long e;')).toEqual([
      'variable a: unsigned long long',
      'variable b: short',
      'variable c: unsigned int',
      'variable d: signed char',
      'variable e: long double',
    ]);
    expect(tipos('unsigned _BitInt( 7 ) a; _BitInt(9) b; signed _BitInt(3) c;', 'c')).toEqual([
      'variable a: unsigned _BitInt(7)',
      'variable b: _BitInt(9)',
      'variable c: _BitInt(3)',
    ]);
  });

  it('deshace los alias y colapsa las referencias que llegan por ellos', () => {
    expect(
      tipos(
        'using L = int&; using R = int&&; extern L& a; extern L&& b; extern R& c; extern R&& d; extern const L e;',
      ).slice(2),
    ).toEqual([
      'variable a: int &',
      'variable b: int &',
      'variable c: int &',
      'variable d: int &&',
      'variable e: int &',
    ]);
    expect(tipos('using P = int*; extern const P p; typedef int A[2]; extern const A a;')).toEqual([
      'alias P: int *',
      'variable p: int *const',
      'alias A: int[2]',
      'variable a: const int[2]',
    ]);
    expect(tipos('using F = int(double); F f; extern F *g; extern const F *h;')).toEqual([
      'alias F: int (double)',
      'funcion f: int (double)',
      'variable g: int (*)(double)',
      'variable h: int (*)(double)',
    ]);
  });

  it('ajusta los parámetros: arrays y funciones pasan a punteros', () => {
    expect(tipos('void ajuste(int a[10], const int b, int h(double), int c[2][3]);')).toEqual([
      'funcion ajuste: void (int *, const int, int (*)(double), int (*)[3])',
    ]);
    expect(tipos('void f(int a[const 5], int b[static 3], int c[*]);', 'c')).toEqual([
      'funcion f: void (int *const, int *, int *)',
    ]);
    expect(tipos('void f(int p, decltype(p) q);')).toEqual(['funcion f: void (int, int)']);
  });

  it('entiende que un único void sin nombre es no recibir nada', () => {
    expect(tipos('int f(void); using V = void; int g(V);')).toEqual([
      'funcion f: int ()',
      'alias V: void',
      'funcion g: int ()',
    ]);
    expect(tipos('int f(void); int g();', 'c')).toEqual(['funcion f: int (void)', 'funcion g: int (void)']);
  });

  it('lee miembros, métodos, constructores y punteros a miembro', () => {
    expect(
      tipos(
        'struct S { S(); S(int); ~S(); int n; static int k; int leer() const; void poner(this S& self, int); };\nint S::*pm; int (S::*pf)() const;',
      ),
    ).toEqual([
      'constructor S: ()',
      'constructor S: (int)',
      'destructor ~S: ()',
      'miembro n: int',
      'miembro k: int',
      'metodo leer: int () const',
      'metodo poner: void (S &, int)',
      'variable pm: int S::*',
      'variable pf: int (S::*)() const',
    ]);
  });

  it('lee el retorno final, auto y las plantillas', () => {
    expect(tipos('auto f(int n) -> int (*)[3]; auto g(); decltype(auto) h();')).toEqual([
      'funcion f: auto (int) -> int (*)[3]',
      'funcion g: auto ()',
      'funcion h: decltype(auto) ()',
    ]);
    const plantilla = 'template <class T, int N, class... Ts> void f(T (&a)[N], const T b, Ts&&... args);';
    expect(tipos(plantilla)).toEqual(['funcion f: void (T (&)[N], const T, Ts &&...)']);
    expect(
      entender(analizar(`${plantilla} int x;`, 'cpp')).declarados.map(({ enPlantilla }) => enPlantilla),
    ).toEqual([true, false]);
    expect(tipos('template <class T> void f(typename T::value_type* p, std::integral auto n);')).toEqual([
      'funcion f: void (typename T::value_type *, std::integral auto)',
    ]);
  });

  it('calcula decltype de un nombre, con paréntesis y sin ellos', () => {
    expect(
      tipos('extern int x; extern decltype(x) a; extern decltype((x)) b; extern decltype(x + 1) c;'),
    ).toEqual(['variable x: int', 'variable a: int', 'variable b: int &', 'variable c: decltype(x + 1)']);
    expect(tipos('int x; typeof((x)) a; typeof(int *) b;', 'c')).toEqual([
      'variable x: int',
      'variable a: int',
      'variable b: int *',
    ]);
  });

  it('conoce los sinónimos de la biblioteca y los nombres con argumentos', () => {
    expect(tipos('std::size_t n; std::vector< int > v; ::std::string s; const std::string t;')).toEqual([
      'variable n: unsigned long',
      'variable v: std::vector<int>',
      'variable s: std::string',
      'variable t: const std::string',
    ]);
    expect(tipos('struct S { using T = int; }; S::T n;').at(-1)).toBe('variable n: int');
  });

  it('calcula el tamaño de un array con constantes y contando el inicializador', () => {
    expect(
      tipos(
        'constexpr int K = 4; const int M{3}; int a[K * 2 + 1], b[0x10], c[010], d[-(-5) % M], e[(7 - 1) / 2];\nint f[] = {1, 2, 3}; char g[] = "ñu\\n";',
      ).slice(2),
    ).toEqual([
      'variable a: int[9]',
      'variable b: int[16]',
      'variable c: int[8]',
      'variable d: int[2]',
      'variable e: int[3]',
      'variable f: int[3]',
      'variable g: char[5]',
    ]);
    expect(tipos('void f(int n) { }\nint n = 3; int a[n];', 'c').at(-1)).toBe('variable a: int[n]');
  });

  it.each([
    ['3 | 4', 7],
    ['6 ^ 3', 5],
    ['6 & 3', 2],
    ['2147483647 & 5', 5],
    ['(0 & 3) + 1', 1],
    ['1 << 4', 16],
    ['1 << 30', 1073741824],
    ['40 >> 2', 10],
    ['40 >> 0', 40],
    ['1 + (1 < 2)', 2],
    ['1 + (2 < 2)', 1],
    ['1 + (3 > 2)', 2],
    ['1 + (2 > 2)', 1],
    ['1 + (2 <= 2)', 2],
    ['1 + (3 <= 2)', 1],
    ['1 + (2 >= 2)', 2],
    ['1 + (1 >= 2)', 1],
    ['1 + (2 == 2)', 2],
    ['1 + (2 == 3)', 1],
    ['1 + (2 != 3)', 2],
    ['1 + (2 != 2)', 1],
    ['1 + (2 && 3)', 2],
    ['1 + (2 && 0)', 1],
    ['1 + (0 && 3)', 1],
    ['1 + (0 || 3)', 2],
    ['1 + (3 || 0)', 2],
    ['1 + (0 || 0)', 1],
    ['1 + !0', 2],
    ['1 + !5', 1],
    ['+4', 4],
    ['1 + true', 2],
    ['1 + false', 1],
    ['1 ? 2 : 3', 2],
    ['0 ? 2 : 3', 3],
    ["'A'", 65],
    ["u8'A'", 65],
    ['0XF', 15],
    ['0B11', 3],
    ["1'0", 10],
    ['10uLL', 10],
  ])('en `int a[%s]` hay %i elementos, como dicen GCC y Clang', (escrito, cuantos) => {
    expect(tipos(`int a[${escrito}];`)).toEqual([`variable a: int[${cuantos}]`]);
  });

  it.each([
    '1 << 31',
    '8 >> 32',
    '~0 + 3',
    '7 / 0',
    '7 % 0',
    '2147483648 & 5',
    '5 & 2147483648',
    'n ? 2 : 3',
  ])('no se inventa cuánto vale `%s`', (escrito) => {
    expect(errores(`int n = 1; int a[${escrito}];`)).toEqual([
      expect.stringContaining(`\`${escrito}\` no es una constante que se conozca aquí`),
    ]);
  });

  it('una clase definida después de anunciarla ya sirve para declarar objetos', () => {
    expect(tipos('struct S; extern S a; struct S { int n; }; S b; struct Q; Q *q;')).toEqual([
      'variable a: S',
      'miembro n: int',
      'variable b: S',
      'variable q: Q *',
    ]);
    expect(tipos('struct S { int n; }; struct S a;', 'c')).toEqual([
      'miembro n: int',
      'variable a: struct S',
    ]);
  });

  it('un objeto const sin valor vale si su clase se lo da', () => {
    expect(
      errores(
        'struct A { int n; A(); }; struct B { int n = 1; }; struct C { static int n; }; const A a; const B b; const C c[2]; const std::string s;',
      ),
    ).toEqual([]);
  });

  it('un tipo de dentro de una clase se nombra desde fuera con su ruta', () => {
    expect(
      tipos('struct S { using T = int; struct D { using U = long; }; T a; }; S::T b; S::D::U c;').slice(-2),
    ).toEqual(['variable b: int', 'variable c: long']);
  });

  it('lo que se declara dentro de una plantilla o de una función no sale de ella', () => {
    expect(errores('template <class T> void f(T); T x;')).toHaveLength(1);
    expect(tipos('extern long a; void f(int a, decltype(a) b); extern decltype(a) c;').at(-1)).toBe(
      'variable c: long',
    );
    expect(tipos('extern long a; auto f(int a) -> decltype(a); extern decltype(a) c;')).toEqual([
      'variable a: long',
      'funcion f: auto (int) -> int',
      'variable c: long',
    ]);
  });

  it('el tamaño que falta sale del inicializador, y si no lo da se queda sin decir', () => {
    expect(tipos('int a[] = {7}; char b[] = {"abc"}; extern int c[]; extern int d[] = {1, 2};')).toEqual([
      'variable a: int[1]',
      'variable b: char[4]',
      'variable c: int[]',
      'variable d: int[2]',
    ]);
  });

  it('el tamaño que depende de una plantilla se queda como está escrito', () => {
    const conPlantilla = (limite: string) =>
      tipos(`template <int N, class T, class... Ts> struct S { int a[${limite}]; };`);
    for (const limite of [
      'N',
      'N + 1',
      '2 * N',
      'sizeof...(Ts)',
      'sizeof(T)',
      '(N)',
      'N ? 1 : 2',
      '1 ? N : 2',
      '1 ? 2 : N',
    ])
      expect(conPlantilla(limite), limite).toEqual([`miembro a: int[${limite}]`]);
  });

  it('un `const` sin valor, con cada forma de darlo y de no darlo', () => {
    const queja = (clase: string) => errores(`struct A { ${clase} }; const A a;`).length;
    expect(queja('int n;')).toBe(1);
    expect(queja('int n; A(int);')).toBe(1);
    expect(queja('int n; A() = default;')).toBe(1);
    expect(queja('int n = 1; int m;')).toBe(1);
    expect(queja('int n; void f();')).toBe(1);
    expect(queja('int n; A();')).toBe(0);
    expect(queja('')).toBe(0);
    expect(queja('void f();')).toBe(0);
    expect(errores('struct B { int n; }; struct A { int n = 1; }; const A a;')).toEqual([]);
    expect(errores('extern const int a; const int b = 1;')).toEqual([]);
  });

  it('guarda las palabras que hablan del nombre y no del tipo', () => {
    const { declarados } = entender(analizar('static inline constexpr int f(int);', 'cpp'));
    expect(declarados.map(({ sueltas }) => sueltas)).toEqual([['static', 'inline', 'constexpr']]);
  });
});

describe('lo que la norma no deja', () => {
  it('en C++', () => {
    const malas = [
      'extern int &a[3];',
      'extern int *&&*p;',
      'using R = int&; extern R* p;',
      'extern int &&&r;',
      'extern void &r;',
      'extern void a[2];',
      'using F = int(); extern F a[2];',
      'extern int a[2][];',
      'int a[0]; int b[2 - 5];',
      'int f()[3];',
      'int f()();',
      'struct S; int &S::*p;',
      'struct S; void S::*p;',
      'using M = int() const; extern M *p;',
      'using M = int() const; extern M &p;',
      'using M = int() const; void f(M m);',
      'int f() const;',
      'struct S { static int f() const; };',
      'void x;',
      'struct S; S x; S y[2];',
      'struct S; struct T { S x; int n[]; };',
      'int &r;',
      'int a[];',
      'const int k;',
      'struct S { int n; }; const S s; enum E { e }; const E f;',
      'struct S { S() = default; int n; }; const S s;',
      'auto x; auto *y;',
      'auto a[2] = {1, 2};',
      'extern decltype(auto) *p;',
      'const decltype(auto) f();',
      'void f(decltype(auto) x);',
      'auto *f() -> int; int g() -> int; const auto h() -> int;',
      'void f(void x); void g(int, void);',
      'void f(this int x);',
      'struct S { void f(int, this S&); void g(this S&) const; };',
      'unsigned double x;',
      'using I = int; unsigned I x;',
      'const x = 3;',
      'int n = 3; int a[n];',
      'typedef int T = 3;',
    ];
    expect(malas.flatMap((texto) => errores(texto))).toMatchInlineSnapshot(`
      [
        "[dcl.array] ¶4 «[3]» No hay arrays de referencias: los elementos de un array son objetos, y una referencia no lo es.",
        "[dcl.ref] ¶5 «*» No hay punteros a referencias: una referencia no es un objeto, así que no tiene dirección propia que guardar.",
        "[dcl.ref] ¶5 «*» No hay punteros a referencias: una referencia no es un objeto, así que no tiene dirección propia que guardar.",
        "[dcl.ref] ¶5 «&» No hay referencias a referencias. Solo pueden juntarse dos si una viene de un alias o de una plantilla, y entonces quedan en una.",
        "[dcl.ref] ¶1 «&» No hay referencias a \`void\`: una referencia nombra un objeto o una función, y \`void\` no es ninguna de las dos cosas.",
        "[dcl.array] ¶4 «[2]» No hay arrays de \`void\`: un \`void\` no ocupa nada.",
        "[dcl.array] ¶4 «[2]» No hay arrays de funciones, porque una función no tiene un tamaño que repetir. Un array de punteros a función sí existe: \`(*a[3])(int)\`.",
        "[dcl.array] ¶4 «[2]» Solo el primer corchete puede ir vacío: sin saber cuánto mide cada fila no se sabe dónde empieza la siguiente.",
        "[dcl.array] ¶1 «[0]» Un array tiene al menos un elemento, y aquí pone 0.",
        "[dcl.array] ¶1 «[2 - 5]» Un array tiene al menos un elemento, y aquí pone -3.",
        "[dcl.fct] ¶15 «()» Una función no puede devolver un array. Puede devolver un puntero o una referencia a uno, y entonces hacen falta paréntesis: \`int (*f())[3]\`.",
        "[dcl.fct] ¶15 «()» Una función no puede devolver otra función. Puede devolver un puntero a una: \`int (*f())(int)\`.",
        "[dcl.mptr] ¶4 «S::*» No hay punteros a un miembro que sea una referencia.",
        "[dcl.mptr] ¶4 «S::*» No hay punteros a un miembro de tipo \`void\`: ninguna clase puede tener uno.",
        "[dcl.fct] ¶10 «*» Una función con \`const\` o \`&\` detrás es de una clase: para apuntarla hace falta un puntero a miembro, como \`S::*\`.",
        "[dcl.fct] ¶10 «&» Una función con \`const\` o \`&\` detrás es de una clase, y no se le puede hacer una referencia.",
        "[dcl.fct] ¶10 «M m» Un parámetro de tipo función se convierte en puntero, y no hay punteros a una función con \`const\` o \`&\` detrás: es de una clase.",
        "[dcl.fct] ¶10 «f» \`f\` no se llama sobre ningún objeto, así que no puede llevar \`const\` ni \`&\` detrás de sus parámetros: esas marcas hablan del objeto.",
        "[dcl.fct] ¶10 «f» \`f\` no se llama sobre ningún objeto, así que no puede llevar \`const\` ni \`&\` detrás de sus parámetros: esas marcas hablan del objeto.",
        "[basic.types.general] ¶5 «x» \`x\` sería una variable de tipo \`void\`, que no tiene valores ni ocupa nada. Un \`void*\` sí se puede declarar.",
        "[basic.def] ¶5 «x» \`S\` solo está anunciado: sin su definición no se sabe cuánto ocupa \`x\`.",
        "[basic.def] ¶5 «y» \`S\` solo está anunciado: sin su definición no se sabe cuánto ocupa \`y\`.",
        "[class.mem.general] ¶16 «x» \`S\` solo está anunciado: sin su definición no se sabe cuánto ocupa \`x\`.",
        "[class.mem.general] ¶16 «n» Falta el tamaño de \`n\`: un miembro ocupa su sitio dentro de cada objeto, y hay que saber cuánto.",
        "[dcl.ref] ¶5 «r» \`r\` es una referencia y no dice a qué objeto nombra: una referencia se liga al declararla.",
        "[dcl.array] ¶7 «a» Falta el tamaño de \`a\`: no lo pone entre los corchetes ni hay inicializador del que contarlo.",
        "[dcl.init.general] ¶8 «k» \`k\` es \`const\` y no tiene valor inicial: ya no habría manera de dárselo.",
        "[dcl.init.general] ¶8 «s» \`s\` es \`const\` y no tiene valor inicial: ya no habría manera de dárselo.",
        "[dcl.init.general] ¶8 «f» \`f\` es \`const\` y no tiene valor inicial: ya no habría manera de dárselo.",
        "[dcl.init.general] ¶8 «s» \`s\` es \`const\` y no tiene valor inicial: ya no habría manera de dárselo.",
        "[dcl.spec.auto.general] ¶4 «x» \`x\` se declara con \`auto\` y no tiene inicializador: no hay de dónde sacar el tipo.",
        "[dcl.spec.auto.general] ¶4 «y» \`y\` se declara con \`auto\` y no tiene inicializador: no hay de dónde sacar el tipo.",
        "[dcl.type.auto.deduct] ¶2 «a» \`auto\` no puede deducir un array entero.",
        "[dcl.type.auto.deduct] ¶4 «*p» \`decltype(auto)\` va solo, sin \`const\`, \`*\` ni \`&\`: el tipo entero se copia del inicializador.",
        "[dcl.type.auto.deduct] ¶4 «f()» \`decltype(auto)\` va solo, sin \`const\`, \`*\` ni \`&\`: el tipo entero se copia del inicializador.",
        "[dcl.spec.auto.general] ¶6 «decltype(auto) x» Un parámetro no puede ser \`decltype(auto)\`: al declararlo no hay expresión que mirar.",
        "sintaxis «->» El retorno final (\`->\`) solo puede ir tras los parámetros de lo que se declara, sin \`*\` ni \`&\` delante ni paréntesis alrededor.",
        "[dcl.fct] ¶2 «() ->» Con retorno final (\`->\`), delante del nombre va \`auto\` y nada más: el tipo está detrás de la flecha.",
        "[dcl.fct] ¶2 «() ->» Con retorno final (\`->\`), delante del nombre va \`auto\` y nada más: el tipo está detrás de la flecha.",
        "[dcl.fct] ¶4 «void x» Un parámetro no puede ser \`void\`. Para decir que no recibe nada se deja vacío, o \`(void)\` sin nada más.",
        "[dcl.fct] ¶4 «void» Un parámetro no puede ser \`void\`. Para decir que no recibe nada se deja vacío, o \`(void)\` sin nada más.",
        "[dcl.fct] ¶6 «this int x» El parámetro con \`this\` es el objeto sobre el que se llama: solo puede ser el primero de una función miembro.",
        "[dcl.fct] ¶6 «this S&» El parámetro con \`this\` es el objeto sobre el que se llama: solo puede ser el primero de una función miembro.",
        "[dcl.fct] ¶6 «(this S&) const» Con un parámetro \`this\`, lo que se diga del objeto se dice en su tipo: detrás de los paréntesis no cabe \`const\` ni \`&\`.",
        "[dcl.type.simple] ¶3 «unsigned double» \`unsigned double\` no es ningún tipo: esas palabras no se pueden juntar.",
        "sintaxis «x» Falta el \`;\` que termina la declaración, o una \`,\` antes del nombre siguiente.",
        "[dcl.type.general] ¶3 «const» Falta el tipo: aquí solo hay calificadores, y no se sabe a qué califican.",
        "[dcl.array] ¶1 «n» El tamaño de un array se fija al compilar, y \`n\` no es una constante que se conozca aquí.",
        "[dcl.typedef] ¶1 «= 3» \`T\` es un \`typedef\`: da nombre a un tipo y no puede tener valor.",
      ]
    `);
  });

  it('en C', () => {
    const malas = [
      'struct Q; extern struct Q a[2];',
      'struct Q; struct Q q;',
      'extern void a[2];',
      'typedef int F(void); extern F a[2]; extern const F *p; F *restrict r;',
      'int f(void)[3];',
      'int f(void)(int);',
      'extern int a[2][];',
      'int a[0];',
      'void x;',
      'auto x;',
      'auto a[2] = {1};',
      'void f(void x);',
      'int restrict n;',
      'unsigned double x;',
      'const x;',
      'typedef int T; unsigned T x;',
      'typedef int T = 3;',
    ];
    expect(malas.flatMap((texto) => errores(texto, 'c'))).toMatchInlineSnapshot(`
      [
        "§6.7.7.3 «[2]» No se sabe cuánto ocupa \`struct Q\`, porque aquí todavía no está definido del todo: con eso no se puede hacer un array.",
        "§6.7.1 «q» \`struct Q\` solo está anunciado: sin su definición no se sabe cuánto ocupa \`q\`.",
        "§6.7.7.3 «[2]» No hay arrays de \`void\`: un \`void\` no ocupa nada.",
        "§6.7.7.3 «[2]» No hay arrays de funciones, porque una función no tiene un tamaño que repetir. Un array de punteros a función sí existe: \`(*a[3])(int)\`.",
        "§6.7.4.1 ¶10 «extern const F» Calificar una función con \`const\` no tiene ningún significado definido en C.",
        "§6.7.4.1 «*restrict» \`restrict\` promete que nadie más toca ese objeto, y una función no es un objeto.",
        "§6.7.7.4 «(void)» Una función no puede devolver un array. Puede devolver un puntero a uno, y entonces hacen falta paréntesis: \`int (*f())[3]\`.",
        "§6.7.7.4 «(void)» Una función no puede devolver otra función. Puede devolver un puntero a una: \`int (*f())(int)\`.",
        "§6.7.7.3 «[2]» Solo el primer corchete puede ir vacío: sin saber cuánto mide cada fila no se sabe dónde empieza la siguiente.",
        "§6.7.7.3 «[0]» Un array tiene al menos un elemento, y aquí pone 0.",
        "§6.7.1 «x» \`x\` sería una variable de tipo \`void\`, que no tiene valores ni ocupa nada. Un \`void*\` sí se puede declarar.",
        "§6.7.10 «x» \`x\` se declara con \`auto\` y no tiene inicializador: no hay de dónde sacar el tipo.",
        "§6.7.10 ¶2 «a» En C, con \`auto\` se escribe el nombre a secas: sin \`*\`, sin corchetes y sin paréntesis de función.",
        "§6.7.7.4 «void x» Un parámetro no puede ser \`void\`. Para decir que no recibe nada se deja vacío, o \`(void)\` sin nada más.",
        "§6.7.4.1 ¶2 «int restrict» \`restrict\` solo puede calificar a un puntero a un objeto.",
        "§6.7.3.1 «unsigned double» \`unsigned double\` no es ningún tipo: esas palabras no se pueden juntar.",
        "§6.7.3 «const» Falta el tipo: aquí solo hay calificadores, y no se sabe a qué califican.",
        "sintaxis «x» Falta el \`;\` que termina la declaración, o una \`,\` antes del nombre siguiente.",
        "§6.7.1 «= 3» \`T\` es un \`typedef\`: da nombre a un tipo y no puede tener valor.",
      ]
    `);
  });

  it('en C acepta lo que C++ rechaza: una referencia no existe, pero sí un const sin valor', () => {
    expect(errores('const int k; int a[]; extern void v;', 'c')).toEqual([]);
  });

  it('dos tipos seguidos, con el párrafo de cada lenguaje', () => {
    expect(errores('struct S { int n; }; unsigned long S a;')).toMatchInlineSnapshot(`
      [
        "sintaxis «a» Falta el \`;\` que termina la declaración, o una \`,\` antes del nombre siguiente.",
      ]
    `);
    expect(errores('struct S { int n; }; unsigned long struct S a;', 'c')).toMatchInlineSnapshot(`
      [
        "§6.7.3 «unsigned long struct S» \`unsigned long\` y \`struct S\` son dos tipos, y una declaración empieza por uno solo.",
      ]
    `);
  });

  it('`restrict` solo va con punteros a objetos', () => {
    expect(errores('int *restrict a; int restrict b; void (*restrict c)(void);', 'c')).toMatchInlineSnapshot(`
      [
        "§6.7.4.1 ¶2 «int restrict» \`restrict\` solo puede calificar a un puntero a un objeto.",
        "§6.7.4.1 «*restrict» \`restrict\` promete que nadie más toca ese objeto, y una función no es un objeto.",
      ]
    `);
  });

  it('una función suelta no tiene objeto que calificar', () => {
    expect(errores('int f() const; int g() &; struct S { int h() &; static int i() &&; };'))
      .toMatchInlineSnapshot(`
      [
        "[dcl.fct] ¶10 «f» \`f\` no se llama sobre ningún objeto, así que no puede llevar \`const\` ni \`&\` detrás de sus parámetros: esas marcas hablan del objeto.",
        "[dcl.fct] ¶10 «g» \`g\` no se llama sobre ningún objeto, así que no puede llevar \`const\` ni \`&\` detrás de sus parámetros: esas marcas hablan del objeto.",
        "[dcl.fct] ¶10 «i» \`i\` no se llama sobre ningún objeto, así que no puede llevar \`const\` ni \`&\` detrás de sus parámetros: esas marcas hablan del objeto.",
      ]
    `);
  });

  it('lo que no se puede deducir', () => {
    expect(errores('auto a; auto b = 1; auto f(); auto *g(); int h(auto n);')).toMatchInlineSnapshot(`
      [
        "[dcl.spec.auto.general] ¶4 «a» \`a\` se declara con \`auto\` y no tiene inicializador: no hay de dónde sacar el tipo.",
      ]
    `);
    expect(errores('decltype(auto) a = 1; const decltype(auto) b = 1; decltype(auto) *c = 0;'))
      .toMatchInlineSnapshot(`
      [
        "[dcl.type.auto.deduct] ¶4 «b» \`decltype(auto)\` va solo, sin \`const\`, \`*\` ni \`&\`: el tipo entero se copia del inicializador.",
        "[dcl.type.auto.deduct] ¶4 «*c» \`decltype(auto)\` va solo, sin \`const\`, \`*\` ni \`&\`: el tipo entero se copia del inicializador.",
      ]
    `);
  });

  it('un error no trae otro detrás en la misma declaración', () => {
    expect(errores('int (&a[3])[2]; int f()[3]; int (*g())(); void &h; int &*i[2];')).toMatchInlineSnapshot(`
      [
        "[dcl.array] ¶4 «[3]» No hay arrays de referencias: los elementos de un array son objetos, y una referencia no lo es.",
        "[dcl.fct] ¶15 «()» Una función no puede devolver un array. Puede devolver un puntero o una referencia a uno, y entonces hacen falta paréntesis: \`int (*f())[3]\`.",
        "[dcl.ref] ¶1 «&» No hay referencias a \`void\`: una referencia nombra un objeto o una función, y \`void\` no es ninguna de las dos cosas.",
        "[dcl.ref] ¶5 «*» No hay punteros a referencias: una referencia no es un objeto, así que no tiene dirección propia que guardar.",
      ]
    `);
  });

  it('junta los errores de escritura y los de significado por orden de aparición', () => {
    expect(errores('extern int &a[3];\nint *;').map((error) => error.split(' ')[0])).toEqual([
      '[dcl.array]',
      'sintaxis',
    ]);
  });
});

describe('los literales', () => {
  it('lee enteros en cualquier base, con separadores y sufijos', () => {
    expect(
      ['12', "1'000", '0x1F', '0b101', '017', '0', '3u', '10ULL', '5wb'].map((uno) =>
        valorDeLiteral(uno, 'entero'),
      ),
    ).toEqual([12, 1000, 31, 5, 15, 0, 3, 10, 5]);
    expect(valorDeLiteral('2.5', 'real')).toBeNull();
  });

  it('cuenta lo que ocupa una cadena en su codificación', () => {
    expect(
      ['"hola"', '"ñ"', '"€"', '"😀"', 'u"😀"', 'U"😀"', 'L"ñ"', 'u8"ñ"', '"a\\x41\\0\\n"', '"ab" "c"'].map(
        largoDeCadena,
      ),
    ).toEqual([4, 2, 3, 4, 2, 1, 1, 2, 4, 3]);
  });

  it('un carácter escrito con su número ocupa lo que ocupa el carácter', () => {
    expect(
      [
        '"caf\\u00e9"',
        '"\\U0001F600"',
        'u"\\U0001F600"',
        'U"\\U0001F600"',
        '"\\u{e9}"',
        '"\\x{e9}a"',
        '"\\\\u00e9"',
        '"\\xe9"',
      ].map(largoDeCadena),
    ).toEqual([5, 4, 2, 1, 2, 2, 6, 1]);
  });
});
