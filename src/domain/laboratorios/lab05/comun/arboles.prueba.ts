/**
 * El árbol y los errores de muchos textos cortos, escritos en `_pruebas/arboles.txt` para poder leerlos. Son los
 * sitios donde el analizador tiene que elegir: qué cierra un `>>`, si algo es un tipo o un valor, dónde sigue
 * después de un error.
 */
import { expect, it } from 'vitest';
import { analizar } from './analizador.ts';
import { hijosDe } from './arbol.ts';
import type { Nodo } from './arbol.ts';
import type { Lenguaje } from './lexico.ts';

const CASOS: Readonly<Record<Lenguaje, readonly string[]>> = {
  cpp: [
    // Los moldes con `<`, y el `>>` que cierra dos
    'template <class T> struct V; V<V<int>> a;',
    'template <class T> struct V; template <class U = V<int>> void f(U);',
    'template <class T> struct V; extern V<int> *p; static_cast<V<int>>(*p); template <class U = V<int>, class W = V<V<int>>> void f(U);',
    'template <class T> struct V; template <class U = V<V<int>>> void f(U);',
    'template <class T> struct V; V<V <int> > a; V<int (*)(V<int>)> b;',
    'template <int N> struct A; A<(3 > 2)> a; A<(8 >> 1)> b; A<3> c;',
    'template <int N = (1 > 0)> void f(); template <int N = 8> void g();',
    'extern int x; static_cast<int>(x) > 3; static_cast<int (*)[2]>(&x)[1];',
    'extern int *p; dynamic_cast<int *>(p); reinterpret_cast<long>(p); const_cast<int *>(p);',
    'extern int a, b; a < b; a > b; a >> b; (a < b) > a;',
    'std::vector<std::vector<int>> v; std :: vector < int > w;',
    '::std::string s; extern int n; ::n;',
    'template <class T> void f(typename T::template X<int> a, typename  T::Y b);',
    // Un tipo o un valor entre paréntesis
    'extern int n; sizeof(int); sizeof(n); sizeof n; sizeof(int *); alignof(long); noexcept(n); noexcept(int());',
    'extern int n; (int)n; (int)-n; (int)(n); (n); (n)-n; (int *)&n; (long)~n;',
    'extern int n; (n)+n; int(n + 1); int{}; int{n}; double(3);',
    'template <class... Ts> void f(Ts... ts) noexcept(sizeof...(Ts) == 2);',
    'template <class... Ts> void f(int n = sizeof...(ts));',
    // Declarar o multiplicar
    'struct T; extern T *x; T *y; T &z(); T (*w)(); T(k)();',
    'int T, x; T * x; T & x; T && x; T(x); T[x];',
    'S * p; S & r; S && t; S * p + 1; S p;',
    'int x(int()); int y(int (*)()); int z(int (a)); int w((3));',
    // Clases y enumeraciones
    'struct S { int a; struct D { int b; } d; }; S::D e; struct S f;',
    'struct S final { }; struct D final : S { }; struct final { }; struct E : public S { int n; };',
    'struct { int n; } a; union { int i; float f; } u; class C { public: int n; private: C(); };',
    'enum E { a, b = 3, c, }; enum class F : long { d }; enum struct G; enum : int { e }; E x; F y;',
    'struct S { S(); S(int) : S() { } explicit S(long); ~S(); operator int() const; S &operator=(const S &); };',
    'struct S { S(); }; S::S() { } struct Q { ~Q(); }; Q::~Q() { } int S::*p;',
    'struct S { friend void f(S); friend struct Q; static int n; int m = 3; int k{4}; int b : 3; };',
    'struct S { void f(this S &self); void g(this S self, int); void h(int) const & noexcept; void i() &&; };',
    'struct S { virtual void f() = 0; S() = default; S(S &&) = delete; int n = 0; void g() final; };',
    // Plantillas y conceptos
    'template <class T> concept C = sizeof(T) == 4 && true; template <C T> void f(T); void g(C auto x);',
    'template <class T> concept C = true; C auto x = 3; C decltype(auto) y = 3; template <C... Ts> void h(Ts...);',
    'template <class T> requires (sizeof(T) > 2) void f(T); template <class T> void g(T) requires (sizeof(T) > 2);',
    'template <class T, int N, class... Ts> T f(T (&a)[N], Ts &&...ts); template <> void g<int>(int);',
    'template <class T> using P = T *; P<int> p; using F = int (*)(double); using A = int[3]; using namespace std;',
    // Lo que cuelga de un declarador
    'auto f(int) -> int (*)[3]; auto g() -> auto; auto (*h)() -> int; int (*i[2])(int, ...); int j(...);',
    'int f(int = 3, int b = 4, int = {}); void g(int, int n[3], const int); int k(void);',
    'decltype(auto) a = 1; decltype(a) b; decltype((a)) c; decltype(a + 1) d; auto [e, h] = b;',
    'int a = 1, b(2), c{3}, d[2] = {1, 2}, e[] = {1, {2}}; int f = {};',
    'alignas(8) int a; alignas(double) int b; [[maybe_unused]] int c; [[nodiscard]] int d(); int e [[maybe_unused]];',
    'extern "C" int f(int); extern "C" { int g(); int h(); } unsigned long long int n; long double x;',
    'const volatile int *const *volatile p; int *const (*q)[2]; int const c = 1, *const d = 0;',
    // Expresiones
    'extern int a, b; a = b = 1; a += b; a ? b : a; a ? b : b ? a : b; a, b; -a + b * 2 - 1; !a && b || ~b;',
    'extern int *p; *p++; ++*p; &*p; p[1]; p[1][2]; *p = 3; (*p)++; p--; 1[p];',
    'struct S { int n; int *m; void f(int); }; extern S s, *q; s.n; q->n; *s.m; s.f(1); q->f(s.n); (*q).n;',
    'extern int (*f)(int, int); f(1, 2); f(1, 2)(3); (*f)(1, 2); f; f({}, {1, 2});',
    '"a" "b"; L"x"; \'c\'; 1.5f; 0x1F; 0x1.8p3; true; nullptr; 1\'000; u8"ñ";',
    'template <class... Ts> void f(Ts... ts) noexcept((ts && ...)); template <class... Ts> auto g(Ts... ts) -> decltype((ts + ...));',
    // Textos rotos: qué se dice, dónde, y por dónde se sigue
    ';',
    ';;',
    '',
    'int',
    'int a',
    'int a b;',
    'int a,;',
    'int ,a;',
    'int *;',
    'int (a;',
    'int a);',
    'int a[3;',
    'int a]3[;',
    'int (*a[3);',
    'int a = ;',
    'int a = (1;',
    'int a = 1 +; int b;',
    'int f(int; int b;',
    'int f(int,); int b;',
    'int f(3a);',
    'int () ; int b;',
    'int []; int b;',
    'int (*)(int); int b;',
    'int *(); int b;',
    'int -a; int b;',
    '3 = ; int b;',
    '+; int b;',
    'struct S { int a; ; int b }; int c;',
    'struct S { int a[; int b; }; int c;',
    'struct S { 3; int b; }; int c;',
    'struct S { int b;',
    'struct { ; int c;',
    'struct; int c;',
    'enum { 3 }; int c;',
    'enum E { a b }; int c;',
    'enum E; int c;',
    'using A int; int c;',
    'using = int; int c;',
    'using A = ; int c;',
    'using 3 = int; int c;',
    'using A = int int c;',
    'typedef; int c;',
    'template <class T int c;',
    'template <T> void f(); int c;',
    'template <> int c;',
    'template class T; int c;',
    'template <class T> ; int c;',
    'template <class T, > void f(); int c;',
    'concept C = true; int c;',
    'template <class T> concept = true; int c;',
    'template <class T> concept C; int c;',
    'template <class T> concept 3 = true; int c;',
    'return 3; int c;',
    'if (true) { } int c;',
    'static_assert(true); int c;',
    'delete p; int c;',
    'co_await 3; int c;',
    'co_yield 3; int c;',
    'new int; int c;',
    'goto a; int c;',
    'public: int c;',
    'int a { 1; int c;',
    'int a(1; int c;',
    'int a[2] = {1, 2; int c;',
    '(int) ; int c;',
    '(3; int c;',
    '3); int c;',
    'sizeof; int c;',
    'sizeof(); int c;',
    'sizeof(int; int c;',
    'sizeof...(int); int c;',
    'static_cast<int; int c;',
    'static_cast<int>; int c;',
    'static_cast int(3); int c;',
    'int a ? 1 : 2; int c;',
    '1 ? 2; int c;',
    '1 ? : 2; int c;',
    'f(; int c;',
    'f(1,; int c;',
    'f(1 2); int c;',
    '1 2; int c;',
    '"a" 1; int c;',
    'x.; int c;',
    'x.3; int c;',
    'x->; int c;',
    'x[; int c;',
    'x[]; int c;',
    'alignas int a; int c;',
    'alignas(; int c;',
    '[[a int b; int c;',
    'extern "C" 3; int c;',
    'extern "C" { int a; ',
    'decltype int a; int c;',
    'decltype(3 a; int c;',
    'operator+; int c;',
    'int operator; int c;',
    '~S(); int c;',
    'S::; int c;',
    'int S::; int c;',
    'int S::*; int c;',
    'int (S::*)(); int c;',
    'auto f() -> ; int c;',
    'auto f() -> 3; int c;',
    'int f() noexcept(; int c;',
    'int f() const const; int c;',
    'int f() requires; int c;',
    'this; int c;',
    'int f(this S a, this S b); int c;',
    'int f(int... a, int b); int c;',
    '} int c;',
    '{ int a; } int c;',
    '# int c;',
    'int a@; int c;',
  ],
  c: [
    'int *restrict p; int f(int a[static 3], int b[const *], int c[restrict]); int g(int n, int a[n]);',
    'struct S { int n; struct S *s; }; struct S a; struct Q *q; enum E { x, y = 2 } e; enum E z; S b;',
    'typedef struct { int n; } P; P a, *b; typedef int T; T * c; T (d); T(e);',
    '_Atomic(int) a; _Atomic int b; int *_Atomic c; typeof(a) d; typeof(int *) e; _Bool f; typeof_unqual(a) g;',
    '_Alignas(8) int a; int f(void); int g(); int h(int, ...); int (*i)(int[3]); int j[2][3];',
    'extern int n; (int)n; (int){3}; (int[]){1, 2}; sizeof(int); _Alignof(int); (struct S){1}; sizeof (int){3};',
    'extern int *p, n; *p++; p[n]; n ? n : 1; n = 3, n; &n; !n; "a" "b"; \'c\'; 10u; 1.5L;',
    'int and = 1; int class = 2; int new, using, template, concept, requires, this, namespace;',
    'template <class T> void f(T);',
    'using A = int; int c;',
    'int f() -> int; int c;',
    'int f() const; int c;',
    'int f() noexcept; int c;',
    'int f(int... a); int c;',
    'int &a; int c;',
    'struct S : Q { }; int c;',
    'int f(this int a); int c;',
    'enum class E { a }; int c;',
    'static_cast<int>(3); int c;',
    'int S::*p; int c;',
    'int a[static 3; int c;',
    'int f() requires true; int c;',
    'auto [a, b] = c; int c;',
    'int a(3); int c;',
    'sizeof...(a); int c;',
    'nullptr; int c;',
  ],
};

/** Lo que sabe un nodo y no se ve en su texto ni en sus hijos: cada dato sencillo, con su nombre si es un sí o un no. */
function datosDe(nodo: Nodo): readonly string[] {
  return Object.entries(nodo).flatMap(([clave, dato]) => {
    if (['id', 'regla', 'desde', 'hasta', 'simbolos'].includes(clave) || dato === null || dato === false)
      return [];
    if (dato === true) return [clave];
    if (typeof dato === 'string' || typeof dato === 'number') return dato === '' ? [] : [String(dato)];
    const lista: readonly unknown[] = Array.isArray(dato) ? dato : [];
    const palabras = lista.filter((uno) => typeof uno === 'string');
    return palabras.length === 0 ? [] : [`${clave}=${palabras.join('+')}`];
  });
}

function dibujar(texto: string, nodo: Nodo, margen: string): readonly string[] {
  const hijos = hijosDe(nodo);
  const suyo = hijos.length === 0 ? ` «${texto.slice(nodo.desde, nodo.hasta)}»` : '';
  return [
    `${margen}${[nodo.regla, ...datosDe(nodo)].join(' ')}${suyo}`,
    ...hijos.flatMap((hijo) => dibujar(texto, hijo, `${margen}  `)),
  ];
}

function escribir(texto: string, lenguaje: Lenguaje): string {
  const analisis = analizar(texto, lenguaje);
  const errores = analisis.errores.map(
    ({ desde, hasta, mensaje }) => `  ERROR en ${desde}-${hasta} «${texto.slice(desde, hasta)}»: ${mensaje}`,
  );
  const sentencias = analisis.sentencias.flatMap((una) => dibujar(texto, una, '  '));
  return [`${lenguaje}: ${texto}`, ...errores, ...sentencias].join('\n');
}

it('cada texto tiene su árbol y sus errores', async () => {
  const todos = (['cpp', 'c'] as const).flatMap((lenguaje) =>
    CASOS[lenguaje].map((texto) => escribir(texto, lenguaje)),
  );
  await expect(`${todos.join('\n\n')}\n`).toMatchFileSnapshot('_pruebas/arboles.txt');
});

it('ningún texto rompe el recuento de símbolos: cada uno es de un nodo o está en un error', () => {
  for (const lenguaje of ['cpp', 'c'] as const) {
    for (const texto of CASOS[lenguaje]) {
      const { nodos, simbolos, errores } = analizar(texto, lenguaje);
      const conDueno = Object.values(nodos).flatMap((nodo) => nodo.simbolos);
      expect(new Set(conDueno).size, texto).toBe(conDueno.length);
      for (const indice of conDueno) expect(simbolos[indice], texto).toBeDefined();
      for (const { desde, hasta } of errores) {
        expect(desde, texto).toBeLessThanOrEqual(hasta);
        expect(hasta, texto).toBeLessThanOrEqual(texto.length);
      }
    }
  }
});
