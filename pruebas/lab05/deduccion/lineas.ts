/**
 * Líneas escogidas a mano, con al menos una de cada cosa que sabe hacer la mesa. Sus pasos se guardan en
 * `lineas.txt`, y `contrastar.ts` comprueba que los compiladores aceptan y rechazan las mismas.
 */
import { escenas } from '#dominio/laboratorios/lab05/deduccion/escenas.ts';
import type { Caso } from './generador.ts';

/** Lo que se puede nombrar en las líneas. Con cada una se declara solo lo que usa. */
const DECLARADAS: Readonly<Record<string, string>> = {
  S: 'struct S { int n; S &yo() &; };',
  E: 'enum class E { uno, dos };',
  alfa: 'enum Suelto { alfa };',
  i: 'extern int i;',
  ci: 'extern const int ci;',
  vi: 'extern volatile int vi;',
  d: 'extern double d;',
  p: 'extern int *p;',
  pc: 'extern const int *pc;',
  cp: 'extern int *const cp;',
  a: 'extern int a[3];',
  ca: 'extern const int ca[2];',
  tres: 'extern int *tres[3];',
  m: 'extern int m[2][3];',
  ri: 'extern int &ri;',
  rri: 'extern int &&rri;',
  g: 'int g(double);',
  pg: 'extern int (*pg)(double);',
  h: 'int h(int) noexcept;',
  s: 'extern S s;',
  cs: 'extern const S cs;',
  pm: 'extern int S::*pm;',
  pf: 'extern int (S::*pf)(char) const;',
  v: 'extern std::vector<int> v;',
  vc: 'extern std::vector<const char *> vc;',
  par: 'extern std::pair<int, double> par;',
  cuatro: 'extern std::array<int, 4> cuatro;',
};
const CON_S = new Set(['s', 'cs', 'pm', 'pf']);

/** Las declaraciones que hacen falta para esa línea, cada una en la suya. */
function loQueUsa(linea: string): readonly string[] {
  const nombres = new Set(linea.replaceAll(/"[^"]*"|'[^']*'/gu, '').match(/\b[A-Za-z]\w*\b/gu) ?? []);
  if ([...nombres].some((nombre) => CON_S.has(nombre))) nombres.add('S');
  return Object.entries(DECLARADAS).flatMap(([nombre, declara]) => (nombres.has(nombre) ? [declara] : []));
}

/** Lo que se declara y las líneas que se prueban con eso. */
const GRUPOS: readonly (readonly [string, readonly string[]])[] = [
  [
    'template <class T> void f(T x);',
    [
      'f(i);',
      'f(ci);',
      'f(cp);',
      'f(vi);',
      'f(a);',
      'f(ca);',
      'f(g);',
      'f(h);',
      'f("hola");',
      'f({1, 2});',
      'f(nullptr);',
      'f();',
      'f(i, i);',
      'f(m);',
      'f(E::uno);',
      'f<double>(i);',
      'f<const int>(i);',
      'f<int, int>(i);',
      'f<S>(i);',
      'f(noexiste);',
      'f(f(i));',
    ],
  ],
  ['template <class T> void f(const T x);', ['f(ci);', 'f(i);', 'f(g);']],
  [
    'template <class T> void f(T &x);',
    [
      'f(i);',
      'f(ci);',
      'f(3);',
      'f(a);',
      'f(ca);',
      'f(g);',
      'f(ri);',
      'f(rri);',
      'f(std::move(i));',
      'f(std::move(ci));',
      'f(cs);',
    ],
  ],
  ['template <class T> void f(const T &x);', ['f(3);', 'f(ci);', 'f(a);', 'f(g);', 'f(vi);', 'f(cs);']],
  [
    'template <class T> void f(T &&x);',
    [
      'f(i);',
      'f(ci);',
      'f(3);',
      'f(a);',
      'f(g);',
      'f(std::move(i));',
      'f(std::move(cs));',
      'f(rri);',
      'f<int>(i);',
      'f<int &>(i);',
    ],
  ],
  ['template <class T> void f(const T &&x);', ['f(i);', 'f(3);', 'f(std::move(ci));', 'f(g);']],
  [
    'template <class T> void f(T *x);',
    [
      'f(p);',
      'f(pc);',
      'f(cp);',
      'f(i);',
      'f(nullptr);',
      'f(a);',
      'f(g);',
      'f(&i);',
      'f(m);',
      'f<int &>(p);',
    ],
  ],
  ['template <class T> void f(const T *x);', ['f(p);', 'f(pc);', 'f(g);', 'f(a);', 'f("hola");']],
  ['template <class T> void f(T *const *x);', ['f(&p);', 'f(&cp);', 'f(&pc);']],
  ['template <class T> void f(const T **x);', ['f(&p);', 'f(&pc);']],
  [
    'template <class T, int N> void f(T (&x)[N]);',
    ['f(a);', 'f("hola");', 'f(ca);', 'f(m);', 'f(i);', 'f(p);'],
  ],
  ['template <class T, int N, int M> void f(T (&x)[N][M]);', ['f(m);', 'f(a);']],
  ['template <class T, int N> void f(T (&x)[N], T (&y)[N]);', ['f(a, a);', 'f(ca, ca);', 'f(a, ca);']],
  [
    'template <class T, int N> void f(const T (&x)[N]);',
    ['f({1, 2, 3});', 'f({1, 2.5});', 'f(a);', 'f({});'],
  ],
  ['template <class T> void f(T *const (&x)[3]);', ['f(tres);', 'f(a);']],
  ['template <class T> void f(const T *const (*x)[3]);', ['f(&tres);']],
  ['template <class T> void f(T (&x)[3]);', ['f(a);', 'f(ca);']],
  ['template <int N> void f(int (&x)[N + 1]);', ['f(a);', 'f<2>(a);']],
  ['template <class R, class A> void f(R (*x)(A));', ['f(g);', 'f(pg);', 'f(h);', 'f(i);', 'f(pf);']],
  ['template <class R, class... As> void f(R (*x)(As...));', ['f(g);', 'f(h);']],
  ['template <class A> void f(int (*x)(A, A));', ['f(g);']],
  ['template <class R> void f(R (*x)(double) noexcept);', ['f(g);']],
  ['template <class R, class C> void f(R C::*x);', ['f(pm);', 'f(pf);', 'f(&S::n);', 'f(p);']],
  [
    'template <class T> void f(T a, T b);',
    ['f(i, ci);', 'f(i, d);', 'f<double>(i, d);', 'f(p, nullptr);', 'f("ab", "abc");', 'f(a, p);'],
  ],
  ['template <class T> void f(const T &a, const T &b);', ['f("ab", "ab");', 'f("ab", "abc");']],
  ['template <class T> void f(T a, std::type_identity_t<T> b);', ['f(d, i);', 'f(p, nullptr);']],
  ['template <class T> void f(std::type_identity_t<T> x);', ['f(i);', 'f<int>(d);']],
  ['template <class T> void f(std::decay_t<T> x);', ['f(i);', 'f<const int &>(i);']],
  ['template <class T, class U> void f(T a, U b);', ['f(i, d);', 'f<char>(i, d);', 'f<char, char>(i, d);']],
  ['template <class R, class T> R f(T x);', ['f(i);', 'f<double>(i);']],
  ['template <class T> T f();', ['f();', 'f<int>();', 'f<int[3]>();']],
  ['template <class T = int> void f(T *x = nullptr);', ['f();', 'f(pc);']],
  ['template <class T> void f(T *x = nullptr);', ['f();']],
  ['template <class T, class U = T *> U f(T x);', ['f(i);', 'f(p);']],
  ['template <class... Ts> void f(Ts &&...xs);', ['f(i, 3, cs);', 'f();', 'f(a);']],
  ['template <class T, class... Ts> void f(T x, Ts... xs);', ['f(i, 3, cs);', 'f(i);', 'f();']],
  ['template <class... Ts> void f(const Ts *...xs);', ['f(p, pc);', 'f(p, i);']],
  ['template <class T> void f(std::vector<T> x);', ['f(vc);', 'f(i);', 'f(par);']],
  ['template <class T> void f(const std::vector<T> &x);', ['f(v);']],
  ['template <class A, class B> void f(std::pair<A, B> x);', ['f(par);', 'f(v);']],
  ['template <class A> void f(std::pair<A, A> x);', ['f(par);']],
  ['template <class A> void f(std::pair<A, double> x);', ['f(par);']],
  ['template <class A> void f(std::pair<A, int> x);', ['f(par);']],
  ['template <class T, std::size_t N> void f(std::array<T, N> x);', ['f(cuatro);', 'f(v);']],
  [
    'template <class T> void f(std::initializer_list<T> x);',
    ['f({1, 2, 3});', 'f({1, 2.5});', 'f(i);', 'f({});'],
  ],
  ['template <class T> void f(T *x); template <class T> void f(T x);', ['f(p);', 'f(i);', 'f(a);']],
  ['template <class T> void f(T *x); template <class T> void f(const T *x);', ['f(p);', 'f(pc);']],
  ['template <class T> void f(T &x); template <class T> void f(T &&x);', ['f(i);', 'f(3);', 'f(ci);']],
  ['template <class T> void f(T &x); template <class T> void f(const T &x);', ['f(i);', 'f(ci);', 'f(3);']],
  ['template <class T> void f(T x); template <class T> void f(const T &x);', ['f(i);']],
  [
    'template <class T> void f(const T &x); template <class T, int N> void f(T (&x)[N]);',
    ['f(ca);', 'f(a);'],
  ],
  ['template <class T> void f(const T &x); template <class T> void f(T (&x)(double));', ['f(g);']],
  ['template <class T> void f(const T &x); template <class T> void f(T *const &x);', ['f(p);', 'f(cp);']],
  ['template <class T> void f(const T *const &x); template <class T> void f(T x);', ['f(p);', 'f(pc);']],
  ['template <class T> void f(T x); void f(int);', ['f(i);', 'f(d);', 'f<int>(i);']],
  ['template <class T> void f(T x); void f(long);', ['f(i);', 'f(3L);']],
  ['template <class T> void f(T x); template <class T> void f(std::vector<T> x);', ['f(v);', 'f(i);']],
  [
    'template <class T> void f(T x); template <class T, class... Ts> void f(T x, Ts... xs);',
    ['f(i);', 'f(i, i);'],
  ],
  ['template <class... Ts> void f(Ts... xs); template <class T> void f(T x);', ['f(i);', 'f();']],
  [
    'template <class T> void f(T a, int b); template <class T> void f(int a, T b);',
    ['f(i, i);', 'f(d, i);', 'f(i, d);', 'f(d, d);'],
  ],
  ['template <class T> void f(T x); template <std::integral T> void f(T x);', ['f(i);', 'f(d);']],
  ['template <class T> void f(T &&x); template <std::integral T> void f(T x);', ['f(3);']],
  ['void f(auto x);', ['f(ci);', 'f(a);']],
  ['void f(const auto &x, auto *y);', ['f(i, p);', 'f(i, i);']],
  ['void f(std::integral auto x);', ['f(i);', 'f(d);', 'f(true);']],
  ['void f(std::convertible_to<double> auto x);', ['f(i);', 'f(s);', 'f(p);']],
  ['template <std::same_as<int> T> void f(T x);', ['f(i);', 'f(d);']],
  ['template <std::integral... Ts> void f(Ts... xs);', ['f(i, 3L);', 'f(i, d);', 'f();']],
  [
    'template <class T> requires std::integral<T> && (sizeof(T) == 8) void f(T x);',
    ['f(i);', 'f(3L);', 'f(d);'],
  ],
  [
    'template <class T> requires std::integral<T> || std::floating_point<T> void f(T x);',
    ['f(d);', 'f(p);', 'f(i);'],
  ],
  ['template <class T> requires (!std::integral<T>) void f(T x);', ['f(i);', 'f(d);']],
  ['template <class T> void f(T x) requires std::is_pointer_v<T>;', ['f(p);', 'f(i);', 'f(a);']],
  [
    'template <class T> requires (sizeof(T) > 2 && sizeof(T) < 8) void f(T x);',
    ['f(i);', "f('x');", 'f(d);'],
  ],
  ['template <class T> void f(T x) requires std::is_reference_v<T>;', ['f(ri);', 'f<int &>(i);']],
  ['template <class T> void f(T &&x) requires std::is_lvalue_reference_v<T>;', ['f(i);', 'f(3);']],
  ['template <class T> void f(T &x) requires std::is_const_v<T>;', ['f(ci);', 'f(i);']],
  ['template <class T> void f(T &x) requires std::is_array_v<T>;', ['f(a);', 'f(i);']],
  ['template <class T> void f(T &x) requires std::is_function_v<T>;', ['f(g);', 'f(i);']],
  ['template <class T> void f(T x) requires std::is_class_v<T>;', ['f(s);', 'f(i);', 'f(E::uno);']],
  ['template <class T> void f(T x) requires std::is_enum_v<T>;', ['f(E::uno);', 'f(i);', 'f(alfa);']],
  ['template <class T> void f(T x) requires std::is_arithmetic_v<T>;', ['f(i);', 'f(p);', 'f(d);']],
  ['template <class T, class U> void f(T a, U b) requires std::is_same_v<T, U>;', ['f(i, i);', 'f(i, d);']],
  ['template <std::equality_comparable T> void f(T x);', ['f(i);', 'f(p);', 'f(g);']],
  ['template <std::totally_ordered T> void f(T x);', ['f(i);', 'f(pm);']],
  ['template <std::signed_integral T> void f(T x);', ['f(i);', 'f(3u);']],
  ['template <std::unsigned_integral T> void f(T x);', ['f(i);', 'f(3u);']],
  [
    'template <class T> concept Suma = requires (T a, T b) { a + b; }; template <Suma T> void f(T x);',
    ['f(i);', 'f(s);', 'f(p);'],
  ],
  [
    'template <class T> concept Suma = requires (T a, T b) { { a + b } -> std::same_as<T>; }; template <Suma T> void f(T x);',
    ['f(i);', "f('x');"],
  ],
  [
    'template <class T> concept Tiene = requires { typename T::tipo; }; struct Con { using tipo = int; }; template <Tiene T> void f(T x);',
    ['f(s);', 'f(Con{});', 'f(i);'],
  ],
  [
    'template <class T> concept Apunta = requires (T t) { { *t } -> std::same_as<int &>; }; template <Apunta T> void f(T x);',
    ['f(p);', 'f(pc);', 'f(i);'],
  ],
  [
    'template <class T> concept Guarda = requires (T t) { t.n; }; template <Guarda T> void f(T x);',
    ['f(s);', 'f(i);'],
  ],
  [
    'template <class T> concept Llama = requires (T t) { { t(3) } noexcept; }; template <Llama T> void f(T x);',
    ['f(g);'],
  ],
  [
    'template <class T> concept Doble = requires (T t) { requires sizeof(T) == 8; }; template <Doble T> void f(T x);',
    ['f(d);', 'f(i);'],
  ],
  [
    'template <class T, class U> concept Cabe = sizeof(T) <= sizeof(U); template <class U, Cabe<U> T> void f(U a, T b);',
    ['f(d, i);', 'f(i, d);'],
  ],
  [
    'template <class T> concept Entero = std::integral<T>; template <class T> concept Corto = Entero<T> && sizeof(T) < 4; template <Corto T> void f(T x);',
    ["f('x');", 'f(i);', 'f(d);'],
  ],
  ['template <class T, class U> auto f(T a, U b) -> decltype(a + b);', ['f(i, d);', 'f(s, d);', 'f(p, i);']],
  ['template <class T> auto f(T a) -> decltype(a.n);', ['f(s);', 'f(i);']],
  [
    'template <class T> typename T::tipo f(T x); struct Con { using tipo = double; };',
    ['f(Con{});', 'f(i);', 'f(s);'],
  ],
  [
    'struct M { template <class Self> void yo(this Self &&self); }; extern M o; extern const M co; extern M *po;',
    ['o.yo();', 'co.yo();', 'std::move(o).yo();', 'M{}.yo();', 'po->yo();', 'o.otro();'],
  ],
  [
    'struct M { template <class Self> void yo(this Self &self, int x); }; extern const M co;',
    ['co.yo(3);', 'M{}.yo(3);', 'co.yo();'],
  ],
  ['struct M { template <class T> void corriente(T x); }; extern M o;', ['o.corriente(i);']],
  [
    '',
    [
      'auto x = ci;',
      'auto &x = ci;',
      'const auto &x = 3;',
      'auto &x = 3;',
      'auto &&x = i;',
      'auto &&x = 3;',
      'auto *x = &i;',
      'auto *x = i;',
      'const auto *x = p;',
      'auto x = {1, 2};',
      'auto x = {1, 2.0};',
      'auto x = {};',
      'auto x{1};',
      'auto x{1, 2};',
      'auto x(3);',
      'auto x;',
      'auto x = 1, y = 2.0;',
      'auto x = 1, *y = &i;',
      'const auto x = i, *y = &i;',
      'auto x = a;',
      'auto &x = a;',
      'auto x = g;',
      'auto &x = g;',
      'auto (*x)(double) = g;',
      'auto (&x)[3] = a;',
      'std::integral auto x = d;',
      'std::integral auto x = 3;',
      'const auto x = ci;',
      'decltype(auto) x = i;',
      'decltype(auto) x = (i);',
      'decltype(auto) x = std::move(i);',
      'decltype(auto) x = i + 1;',
      'decltype(auto) x = {1};',
      'decltype(auto) x = rri;',
      'i;',
      'i + 1;',
      'int x = 3;',
      'auto x = noexiste;',
      'auto x = nullptr;',
      'auto S::*x = pm;',
      'g(d);',
      '3(d);',
      'auto x = 3; auto y = 4;',
    ],
  ],
  [
    'template <class T> struct Caja { T valor; Caja(T); };',
    [
      'Caja c(3);',
      'Caja c("hola");',
      'Caja c = 3;',
      'Caja c{3};',
      'Caja c(a);',
      'Caja c(3, 4);',
      'Caja c;',
      'Caja c(s);',
    ],
  ],
  ['template <class T> struct Caja { T valor; explicit Caja(T); };', ['Caja c(3);', 'Caja c = 3;']],
  [
    'template <class T> struct Caja { T valor; Caja(T); }; Caja(const char *) -> Caja<std::string>;',
    ['Caja c("hola");', 'Caja c(3);'],
  ],
  [
    'template <class T> struct Caja { T valor; Caja(T); }; template <class T> Caja(T *) -> Caja<T>;',
    ['Caja c(i);', 'Caja c(p);'],
  ],
  ['template <class T> struct Caja { T valor; Caja(const T &); };', ['Caja c(a);', 'Caja c(ci);']],
  ['template <class T> struct Caja { Caja(T &&); }; extern int j;', ['Caja c(j);', 'Caja c(3);']],
  ['template <class T> struct Caja { template <class U> Caja(U &&); };', ['Caja c(3);']],
  [
    'template <class T> struct Par { T uno; T otro; };',
    ['Par c{1, 2};', 'Par c{1, 2.0};', 'Par c{1};', 'Par c{1, 2, 3};'],
  ],
  [
    'template <class A, class B> struct Dos { Dos(A, B); };',
    ['Dos c(1, 2.5);', 'Dos c(1);', 'Dos c(p, "hola");'],
  ],
  ['template <class T = int> struct Vacia { };', ['Vacia c;', 'Vacia c{};']],
  ['template <class... Ts> struct Tupla { Tupla(Ts...); };', ['Tupla c(1, 2.5);', 'Tupla c(i);']],
  [
    'template <class T> struct Caja { T valor; Caja(T); }; extern Caja<int> k; extern const Caja<double> kc;',
    ['Caja c(k);', 'Caja c(kc);', 'Caja c = k;', 'Caja c(std::move(k));'],
  ],
  ['template <class T, int N> struct Lista { Lista(const T (&)[N]); };', ['Lista c(a);', 'Lista c("hola");']],
  ['template <std::integral T> struct Num { Num(T); };', ['Num c(3);', 'Num c(2.5);']],
];

/** Una línea por cada tipo que calcula la biblioteca, cada rasgo y cada manera de fallar una condición. */
const DE_CONDICIONES: readonly (readonly [string, readonly string[]])[] = [
  ['template <class T> std::remove_const_t<T> *f(T &x);', ['f(ci);', 'f(vi);', 'f(i);']],
  ['template <class T> std::remove_volatile_t<T> *f(T &x);', ['f(vi);', 'f(ci);']],
  ['template <class T> std::remove_cv_t<T> *f(T &x);', ['f(vi);', 'f(ci);', 'f(cp);']],
  ['template <class T> std::remove_cvref_t<T> *f(T &&x);', ['f(ci);', 'f(3);', 'f(vi);']],
  ['template <class T> std::remove_reference_t<T> *f(T &&x);', ['f(ci);', 'f(3);']],
  ['template <class T> std::add_const_t<T> *f(T x);', ['f(i);', 'f(p);']],
  ['template <class T> std::remove_pointer_t<T> &f(T x);', ['f(p);', 'f(pc);', 'f(i);']],
  ['template <class T> std::remove_extent_t<T> *f(T &x);', ['f(a);', 'f(m);', 'f(i);', 'f(ca);']],
  ['template <class T> std::add_lvalue_reference_t<T> f(T &&x);', ['f(i);', 'f(3);']],
  ['template <class T> std::add_rvalue_reference_t<T> f(T &&x);', ['f(i);', 'f(3);']],
  ['template <class T> std::add_pointer_t<T> f(T &&x);', ['f(i);', 'f(3);', 'f(g);', 'f(a);']],
  ['template <class T> std::decay_t<T> f(T &&x);', ['f(ci);', 'f(a);', 'f(g);', 'f(m);', 'f(cp);']],
  ['template <class T> typename std::decay<T>::type f(T &&x);', ['f(ci);', 'f(a);']],
  ['template <class T> typename std::remove_pointer<T>::type f(T x);', ['f(p);', 'f(i);']],
  ['template <class T> using Lejos = const T *; template <class T> Lejos<T> f(T x);', ['f(i);', 'f(p);']],
  ['template <class T> using Lejos = const T *; template <class T> void f(Lejos<T> x);', ['f(p);', 'f(i);']],
  [
    'template <class T> struct Con { using tipo = T *; }; template <class T> typename Con<T>::tipo f(T x);',
    ['f(i);', 'f(p);'],
  ],
  [
    'template <class T, class U = T> struct Con { using tipo = U; }; template <class T> typename Con<T>::tipo f(T x);',
    ['f(i);'],
  ],
  [
    'template <class T> struct Con { using tipo = T *; }; template <class T> typename Con<T>::otro f(T x);',
    ['f(i);'],
  ],
  ['template <class T> T *f(T &&x);', ['f(3);', 'f(i);']],
  ['template <class T> void f(int (*x)(T));', ['f<int>(nullptr);', 'f<void>(nullptr);', 'f<double>(g);']],
  ['template <class T> void f(T S::*x);', ['f<int>(pm);', 'f<int &>(pm);', 'f<void>(nullptr);']],
  ['template <class C> void f(int C::*x);', ['f<S>(pm);', 'f<int>(nullptr);', 'f<E>(nullptr);', 'f(pm);']],
  ['template <class T> void f(T (&x)[3]);', ['f<int>(a);', 'f<void>(a);', 'f<int &>(a);']],
  ['template <class T> T f(int x);', ['f<int(int)>(i);', 'f<int (*)(int)>(i);', 'f<void>(i);']],
  ['template <int N> void f(int (&x)[N * 3]);', ['f<1>(a);', 'f<2>(a);']],
  ['template <int N> void f(int x);', ['f<3>(i);', 'f<int>(i);', 'f<2 + 1>(i);']],
  ['template <class T> void f(int x);', ['f<int>(i);', 'f<3>(i);']],
  ['template <class... Ts> void f(std::pair<Ts, int>... x);', ['f(par);', 'f();']],
  ['template <class... As, class... Bs> void f(std::pair<As, Bs>... x);', ['f(par, par);', 'f(par, i);']],
  ['template <class... Ts> void f(Ts (*...x)(double));', ['f(g, pg);', 'f(g, h);']],
  ['template <class T> void f(T &&x) requires std::is_rvalue_reference_v<T &&>;', ['f(3);', 'f(i);']],
  ['template <class T> void f(T x) requires std::is_member_pointer_v<T>;', ['f(pm);', 'f(p);', 'f(pf);']],
  ['template <class T> void f(T *x) requires std::is_void_v<T>;', ['f<void>(p);', 'f(p);']],
  ['template <class T> void f(T x) requires std::is_integral_v<T>;', ['f(i);', 'f(d);', 'f(E::uno);']],
  ['template <class T> void f(T x) requires std::is_floating_point_v<T>;', ['f(i);', 'f(d);']],
  ['template <class T> void f(T x) requires std::is_class_v<T>;', ['f(v);', 'f(p);']],
  ['template <class T> void f(T &&x) requires std::is_pointer_v<T>;', ['f(p);', 'f(&i);']],
  ['template <class T> void f(T &&x) requires std::integral<T>;', ['f(i);', 'f(3);']],
  ['template <std::equality_comparable T> void f(T &x);', ['f(a);', 'f(pm);', 'f(s);', 'f(g);']],
  ['template <std::totally_ordered T> void f(T &x);', ['f(a);', 'f(i);', 'f(pc);']],
  [
    'template <class T, class U> void f(T *a, U b) requires std::convertible_to<T, U>;',
    ['f<void>(p, i);', 'f(p, d);', 'f(&p, pc);', 'f(&pc, p);'],
  ],
  ['template <class T> void f(T *x) requires std::convertible_to<T, void>;', ['f<void>(p);', 'f(p);']],
  ['template <class T> void f(T x) requires std::convertible_to<T, S>;', ['f(i);', 'f(s);']],
  ['template <class T> requires true void f(T x);', ['f(i);']],
  ['template <class T> requires false void f(T x);', ['f(i);']],
  ['template <class T> requires (sizeof(T) == 4) void f(T x);', ['f(i);', 'f(d);']],
  ['template <class T> requires (!(sizeof(T) == 4)) void f(T x);', ['f(i);', 'f(d);']],
  [
    'template <class T> requires (!std::integral<T> && !std::floating_point<T>) void f(T x);',
    ['f(i);', 'f(d);', 'f(p);'],
  ],
  ['template <class T> requires (sizeof(T) == 4 ? true : false) void f(T x);', ['f(i);', 'f(d);']],
  [
    'template <class T> concept Grande = sizeof(T) >= 8; template <class T> requires Grande<T> || std::integral<T> void f(T x);',
    ['f(d);', 'f(i);', 'f(3.0f);'],
  ],
  [
    'template <class T> requires std::same_as<typename T::tipo, int> void f(T x); struct Con { using tipo = int; };',
    ['f(Con{});', 'f(i);', 'f(s);'],
  ],
  [
    'template <class T> concept Suma = requires (T &a, typename T::tipo b) { a + b; }; template <Suma T> void f(T x);',
    ['f(i);', 'f(s);'],
  ],
  [
    'template <class T> concept Dos = requires (T a) { *a; a + 1; }; template <Dos T> void f(T x);',
    ['f(p);', 'f(i);', 'f(pm);'],
  ],
  [
    'template <class T> concept Da = requires (T a) { { a + 1 } -> std::convertible_to<double>; }; template <Da T> void f(T x);',
    ['f(i);', 'f(p);', 'f(s);'],
  ],
  [
    'template <class T> concept Da = requires (T a) { { *a } -> std::same_as<typename T::tipo>; }; template <Da T> void f(T x);',
    ['f(p);', 'f(i);'],
  ],
  [
    'template <class T> concept Corto = sizeof(T) < 4; template <class T> concept Da = requires (T a) { { *a } -> Corto; }; template <Da T> void f(T x);',
    ['f(&*"ab");', 'f(p);'],
  ],
  [
    'template <class T> concept Hecho = requires { requires std::integral<T>; typename std::vector<T>; }; template <Hecho T> void f(T x);',
    ['f(i);', 'f(d);'],
  ],
  [
    'template <class T> concept Entero = std::integral<T>; void f(Entero auto x); void f(auto x);',
    ['f(i);', 'f(d);'],
  ],
  [
    'template <class T> requires std::integral<T> int f(T x); template <class T> requires std::integral<T> && (sizeof(T) == 4) double f(T x);',
    ['f(i);', 'f(3L);'],
  ],
  [
    'template <class T> concept Uno = std::integral<T>; template <class T> concept Los2 = Uno<T> && (sizeof(T) == 4); template <Uno T> int f(T x); template <Los2 T> double f(T x);',
    ['f(i);', 'f(3L);', 'f(d);'],
  ],
  ['template <class T> int f(T x); double f(int x);', ['f(i);', 'f(d);', 'f<>(i);']],
  ['template <class T> int f(T x); template <class T> double f(T x, int y = 0);', ['f(i);', 'f(i, i);']],
  [
    'template <class... Ts> int f(Ts... xs); template <class T> double f(T x);',
    ['f(i);', 'f(i, i);', 'f();'],
  ],
  [
    'template <class T, class... Ts> int f(T x, Ts... xs); template <class T, class U, class... Ts> double f(T x, U y, Ts... xs);',
    ['f(i);', 'f(i, i);', 'f(i, i, i);'],
  ],
  [
    'template <class... Ts> int f(Ts... xs); template <class... Ts> double f(Ts *...xs);',
    ['f(p, pc);', 'f(p, i);'],
  ],
  [
    'template <class... Ts> int f(Ts &&...xs); template <class... Ts> double f(const Ts &...xs);',
    ['f(i, ci);', 'f(ci, ci);', 'f(3);'],
  ],
  [
    'template <class... Ts> int f(Ts... xs); template <class T, class... Ts> double f(T x, Ts... xs);',
    ['f();', 'f(i);', 'f(i, d, p);'],
  ],
  [
    'template <class... Ts> int f(Ts... xs); template <class... Ts> double f(std::vector<Ts>... xs);',
    ['f(v, vc);', 'f(v, i);'],
  ],
  [
    'template <class T> using Lejos = const T *; template <class T> void f(Lejos<T> x, T y);',
    ['f(p, i);', 'f(p, d);', 'f(pc, 3);'],
  ],
  [
    'template <class A, class B> using Vuelta = std::pair<B, A>; template <class A, class B> A f(Vuelta<A, B> x);',
    ['f(par);', 'f(v);'],
  ],
  [
    'template <class T, class U = T *> using Junto = std::pair<T, U>; template <class T> T f(Junto<T> x);',
    ['f(par);'],
  ],
  ['template <class T> using Mismo = T; template <class T> T *f(Mismo<T> x);', ['f(i);', 'f(cp);']],
  ['template <class T> using Mismo = T; template <class T> void f(Mismo<T &&> x);', ['f(i);', 'f(3);']],
  ['template <class T> using Nada = int; template <class T> void f(Nada<T> x);', ['f(i);', 'f<double>(i);']],
  [
    'template <class T> using Dentro = std::type_identity_t<T>; template <class T> void f(Dentro<T> x);',
    ['f(i);', 'f<int>(d);'],
  ],
  [
    'template <class... Ts> using Dos = std::pair<Ts...>; template <class T> T f(Dos<T, double> x);',
    ['f(par);', 'f(i);'],
  ],
  ['template <class T> int f(std::vector<T> x); template <class T> double f(T x);', ['f(v);', 'f(i);']],
  [
    'template <class T> int f(T x, T y); template <class T, class U> double f(T x, U y);',
    ['f(i, i);', 'f(i, d);'],
  ],
  [
    'template <class T> int f(T x, int y); template <class T> double f(int x, T y);',
    ['f(i, i);', 'f(d, i);'],
  ],
];

/** Lo que no salía bien antes de una revisión, y situaciones como las que la norma pone de ejemplo. */
const DE_LA_REVISION: readonly (readonly [string, readonly string[]])[] = [
  [
    'template <class... Ts> void f(Ts... xs, int y);',
    ['f(3);', 'f(1, 2);', 'f();', 'f<int>(1, 2);', 'f<int>(1);'],
  ],
  [
    'template <class U, class... Ts> void f(Ts... xs, U y);',
    ['f(i);', 'f(i, d);', 'f<int, char, long>(1, 2, 3);'],
  ],
  [
    'template <class... Ts> void f(Ts... xs);',
    [
      'f<int, double>(1, 2, 3);',
      'f<double>(1);',
      'f<int, char>(1);',
      'f<int *, int *>(0, 0, 0);',
      'f<3>(1);',
    ],
  ],
  [
    'template <class T, class... Ts> T f(T x, Ts... xs);',
    ['f<double>(1, 2);', 'f<double, double>(1, 2, 3);', 'f<double, int *>(1, 2);'],
  ],
  ['template <class... Ts> void f(std::pair<Ts, int>... xs);', ['f<int>(par);', 'f<int>(3);']],
  ['template <class... As, class... Bs> void f(std::pair<As, Bs>... xs);', ['f<int>(par);']],
  [
    'template <class... Ts> int f(Ts... xs); template <class T, class... Ts> long f(T x, Ts... xs); template <class T, class U> char f(T x, U y);',
    ['f();', 'f(1);', 'f(1, 2);', 'f(1, 2, 3);'],
  ],
  [
    'template <class T, class... Ts> int f(T *x, Ts... xs); template <class T, class... Ts> long f(T x, Ts... xs);',
    ['f(p);', 'f(p, 3);', 'f(3);'],
  ],
  [
    'template <class T, class... Ts> int f(T *x, Ts... xs); template <class T> long f(T x);',
    ['f(p);', 'f(3);'],
  ],
  [
    'template <class T, class... Ts> int f(T x, Ts... xs); template <class T> long f(T x);',
    ['f(p);', 'f(p, 3);'],
  ],
  [
    'template <class T, class... Ts> int f(T x, Ts... xs); template <class T> long f(T x, int y = 0);',
    ['f(3);', 'f(3, 4);', 'f(3, 4.5);'],
  ],
  ['template <class T> int f(T x); long f(...);', ['f(3);', 'f(s);', 'f(a);']],
  ['template <class T> int f(T *x); long f(...);', ['f(p);', 'f(3);', 'f({1});']],
  ['template <class T> int f(T x, ...);', ['f(3);', 'f(3, 4.5, p);', 'f();']],
  [
    'template <class T> int f(T x, ...); template <class T> long f(T x, int y);',
    ['f(3, 4);', "f(3, 'a');", 'f(3, p);'],
  ],
  [
    'template <class T> int f(T x); template <class T> long f(std::type_identity_t<T> x);',
    ['f<int>(i);', 'f(i);'],
  ],
  ['template <class T> int f(T *x); template <class T> long f(std::type_identity_t<T> *x);', ['f<int>(p);']],
  [
    'template <class T> int f(T x, std::type_identity_t<T> y); template <class T> long f(T x, T y);',
    ['f(i, i);', 'f(i, d);'],
  ],
  ['template <class T> int f(T x); template <class U> int f(U x);', ['f(i);']],
  ['template <class T> int f(const T x); template <class T> int f(T x);', ['f(i);']],
  ['template <class T> int f(T x); template <class T> long f(T x);', ['f(i);']],
  ['int f(double x); int f(double x); template <class T> long f(T *x);', ['f(d);', 'f(p);']],
  ['long f(double x); template <class T> int f(T x);', ['f(d);', 'f(3);', "f('a');"]],
  ['long f(const int *x); template <class T> int f(T *x);', ['f(p);', 'f(pc);']],
  ['long f(const int &x); template <class T> int f(T &x);', ['f(i);', 'f(ci);', 'f(3);']],
  ['template <class T> int f(T &x); template <class T> long f(T &&x);', ['f(i);', 'f(3);', 'f(g);']],
  ['template <class T> long f(const T &x); template <class T> int f(T &&x);', ['f(i);', 'f(3);', 'f(ci);']],
  ['long f(int x, double y); long f(double x, int y); template <class T> int f(T *x);', ['f(1, 2);']],
  [
    'template <class T> long f(int x, T y); template <class T> long f(T x, double y);',
    ['f(1, 2.5);', 'f(1, 2);'],
  ],
  ['template <class T> void f(T x) requires requires { x + 1; };', ['f(i);', 'f(p);', 'f(s);', 'f(a);']],
  ['template <class T> void f(T x) requires requires { x.n; };', ['f(s);', 'f(i);']],
  ['template <class T> void f(T &x) requires requires { *x; };', ['f(p);', 'f(i);', 'f(a);']],
  ['template <class T> void f(T x) requires (!requires { x + 1; });', ['f(i);', 'f(s);']],
  [
    'template <class T> void f(T x) requires requires { { x + x } -> std::same_as<T>; };',
    ['f(i);', "f('a');"],
  ],
  ['template <class T> void f(T x) requires requires (int *x) { *x; };', ['f(i);']],
  ['template <class T> void f(T x) requires requires (decltype(x) y) { y + x; };', ['f(i);', 'f(p);']],
  ['template <class T> void f(T x) requires std::is_same_v<decltype(x), int>;', ['f(i);', 'f(ci);', 'f(d);']],
  ['template <class T> void f(T &&x) requires std::is_same_v<decltype(x), int &>;', ['f(i);', 'f(3);']],
  ['template <class T> void f(T x) requires std::is_same_v<decltype(x + 1), double>;', ['f(d);', 'f(i);']],
  ['template <class T> void f(T x) requires std::is_same_v<decltype((x)), int &>;', ['f(i);', 'f(d);']],
  [
    'template <class T> void f(T x) requires std::is_pointer_v<std::remove_reference_t<decltype(*x)>>;',
    ['f(&p);', 'f(p);', 'f(i);'],
  ],
  ['template <class T> void f(T x) requires (sizeof(x) == 4);', ['f(i);', 'f(d);']],
  ['template <class T> void f(T x) requires (sizeof(T));', ['f(i);']],
  [
    'template <class T> void f(T x) requires (!std::same_as<typename T::tipo, int>); struct Con { using tipo = char; };',
    ['f(i);', 'f(Con{});'],
  ],
  [
    'template <class T> void f(T x) requires (!(std::integral<T> && std::same_as<typename T::tipo, int>)); struct Con { using tipo = char; };',
    ['f(d);', 'f(Con{});'],
  ],
  ['template <class T> void f(T x) requires std::same_as<std::common_type_t<T, int>, int>;', ['f(i);']],
  ['template <class T> void f(T x) requires std::three_way_comparable<T>;', ['f(i);']],
  ['template <class T> std::enable_if_t<std::is_integral_v<T>, T> f(T x);', ['f(i);']],
  ['template <class T, short N> void f(std::array<T, N> x);', ['f(cuatro);']],
  ['template <class T, int N> void f(std::array<T, N> x);', ['f(cuatro);']],
  ['template <class T, unsigned long N> void f(std::array<T, N> x);', ['f(cuatro);']],
  ['template <class T, T N> void f(int (&x)[N]);', ['f(a);']],
  ['template <class T, bool B> void f(T (*x)(double) noexcept(B));', ['f(g);']],
  [
    'template <int N> struct Num { }; template <short N> void f(Num<N> x); extern Num<3> tres3;',
    ['f(tres3);', 'f<3>(tres3);'],
  ],
  [
    'template <short N> struct Num { }; template <short N> void f(Num<N> x); extern Num<3> tres3;',
    ['f(tres3);'],
  ],
  [
    'template <class T> void f(std::initializer_list<std::initializer_list<T>> x);',
    ['f({{1, 2}, {3}});', 'f({{1, 2}, {2.5}});', 'f({1, 2});', 'f({{1}, {}});'],
  ],
  ['template <class T> void f(T (&&x)[2][2]);', ['f({{1, 2}, {3, 4}});', 'f({{1, 2}, {3, 4}, {5, 6}});']],
  [
    'template <int M, int N> void f(const int (&x)[M][N]);',
    ['f({{1, 2}, {3, 4}});', 'f({{1, 2}, {3}});', 'f(m);'],
  ],
  ['template <class T, int N> void f(const T (&x)[N], T y);', ['f({1, 2}, 3);', 'f({1, 2}, 3.5);']],
  [
    'template <class T, int N> void f(const T (&x)[N], const T (&y)[N]);',
    ['f({1, 2}, {3, 4});', 'f({1, 2}, {3});', 'f({1, 2}, ca);'],
  ],
  [
    'template <class T> void f(T x, std::initializer_list<T> y);',
    ['f(1, {2, 3});', 'f(1.5, {2, 3});', 'f(1.5, {});'],
  ],
  [
    'template <class T> void f(const std::type_identity_t<T> (&x)[2], T y);',
    ['f({1, 2}, 3.5);', 'f({i, 2}, 3.5);', 'f({1.5, 2}, 3);', "f({'a', 2}, 3L);", 'f({300, 2}, true);'],
  ],
  [
    '',
    [
      'auto x = 5, y = {1, 2};',
      'auto x = {1}, y = {2};',
      'auto x = {1}, y = {2.5};',
      'auto x = i, &y = i, &&z = 3;',
      'auto x = i, y = ci;',
      'auto &x = i, &y = ci;',
      'decltype(auto) x = a;',
      'decltype(auto) x = (a);',
      'decltype(auto) x = g;',
      'decltype(auto) x = (g);',
      'decltype(auto) x = i, y = (i);',
      'decltype(auto) x = s.n;',
      'decltype(auto) x = (s.n);',
      'auto x = ri;',
      'auto &&x = rri;',
      'auto &x = ri;',
    ],
  ],
  [
    'template <class T> struct Caja { Caja(T); };',
    ['Caja c(1), k(2.0);', 'Caja c(1), k(2);', 'Caja c(1, );'],
  ],
  [
    'template <class T> struct Caja { T x; }; template <class T> Caja(T) -> Caja<T>;',
    ['Caja c{3};', 'Caja c(3);', 'Caja c = {3};', 'Caja c{};'],
  ],
  [
    'template <class T> struct Caja { T x; int y; };',
    [
      'Caja c{3, 4.5};',
      'Caja c{3, d};',
      'Caja c{3, 4};',
      "Caja c{3, 'a'};",
      'Caja c{3, i};',
      'Caja c{3, 4L};',
      'Caja c{3};',
    ],
  ],
  [
    'template <class T> struct Caja { T x; double y; };',
    ['Caja c{3, 4};', 'Caja c{3, i};', 'Caja c{3, 2.5f};', 'Caja c(3, i);'],
  ],
  [
    'template <class T> struct Caja { T x; char y; };',
    ['Caja c{3, 4};', 'Caja c{3, 400};', 'Caja c{3, i};', 'Caja c(3, 400);'],
  ],
  ['template <class T> struct Caja { T x; bool y; };', ['Caja c{3, p};', 'Caja c{3, 1};', 'Caja c(3, p);']],
  ['template <class T> struct Caja { T x[2]; };', ['Caja c{1, 2};', 'Caja c{{1, 2}};']],
  ['template <class T> struct Caja { T x; S y; };', ['Caja c{1, s};', 'Caja c{1, 2};']],
  ['template <class T> class Caja { T x; };', ['Caja c{3};']],
  [
    'template <class T> struct Caja { Caja(T, int); };',
    ['Caja c{3, 4.5};', 'Caja c(3, 4.5);', 'Caja c{3, 4};', 'Caja c{3, d};'],
  ],
  [
    'template <class T> struct Caja { Caja(T, T, int); template <class U> Caja(int, T, U); };',
    ['Caja c(1, 2, 3);', 'Caja c(1, 2.5, 3);'],
  ],
  [
    'template <class T> struct Caja { Caja(T); template <class U> Caja(U *); };',
    ['Caja c(3);', 'Caja c(p);'],
  ],
  ['template <class T> struct Caja { Caja(T); }; Caja(int) -> Caja<double>;', ['Caja c(3);', 'Caja c(3L);']],
  ['template <class T> struct Caja { explicit Caja(T); Caja(double); };', ['Caja c = 3;', 'Caja c(3);']],
  [
    'template <class T> struct Caja { Caja(T); };',
    [
      'Caja c(S{1});',
      'Caja c(int{});',
      'Caja c(int(3));',
      'Caja c(double(i + 1));',
      'Caja c(std::vector<int>{1, 2});',
    ],
  ],
  [
    'template <class T> void f(T x);',
    ['f(i, );', 'f<int>(i);', 'f<int, >(i);', 'f(std::vector<int>{1, 2});'],
  ],
  // Un paquete frente a un parámetro suelto, y dos que no empiezan en el mismo sitio.
  [
    'template <class T, class... Ts> int f(T &&x, Ts &&...xs); template <class... Ts> long f(Ts &...xs);',
    ['f(i);', 'f(i, d);', 'f(3, d);'],
  ],
  [
    'template <class T, class... Ts> int f(T &&x, Ts *...xs); template <class... Ts> long f(Ts *...xs);',
    ['f(p);', 'f(p, p);', 'f(3);'],
  ],
  ['std::vector<int> f(auto x, auto y);', ['f(i, d);']],
  ['std::pair<int, double> f(auto x, std::integral auto y);', ['f(d, i);', 'f(d, d);']],
];

/** Lo que queda en los bordes: lo que se escribe a mano, lo que se convierte y lo que casi encaja. */
const DE_LOS_BORDES: readonly (readonly [string, readonly string[]])[] = [
  [
    'template <class T> int f(T x, bool y); template <class T> long f(T x, const void *y);',
    ['f(i, p);', 'f(i, 3);'],
  ],
  [
    'template <class T> int f(T x, bool y); template <class T> long f(T x, int y);',
    ['f(i, p);', "f(i, 'a');", 'f(i, true);'],
  ],
  [
    'struct De { De(int); explicit De(double); }; template <class T> void f(T x, De y);',
    ['f(i, 3);', 'f(i, 2.5);', 'f(i, p);'],
  ],
  [
    'struct De { De(int); }; template <class T> int f(T x, De y); template <class T> long f(T x, double y);',
    ['f(i, 3);'],
  ],
  [
    'struct De { De(int); }; template <class T> int f(T x, De y); template <class T> long f(T x, ...);',
    ['f(i, 3);', 'f(i, p);'],
  ],
  [
    'template <class T> int f(T x, int (&y)(double)); template <class T> long f(T x, int (&&y)(double));',
    ['f(i, g);'],
  ],
  [
    'template <class T> int f(T x, std::initializer_list<int> y); template <class T> long f(T x, std::initializer_list<double> y);',
    ['f(i, {1, 2});'],
  ],
  [
    'template <class T> int f(T *x, std::initializer_list<int> y); template <class T> long f(T x, std::initializer_list<int> y);',
    ['f(p, {1, 2});'],
  ],
  ['void h1(int &&); void k1(int &); template <class T> void f(void (*x)(T &));', ['f(h1);', 'f(k1);']],
  ['void h1(int &&); void k1(int &); template <class T> void f(void (*x)(T &&));', ['f(h1);', 'f(k1);']],
  ['struct Otra { int n; }; template <class T> void f(T S::*x);', ['f(&S::n);', 'f(&Otra::n);', 'f(p);']],
  [
    'struct Otra { int n; }; template <class T, class U> void f(T U::*x);',
    ['f(&S::n);', 'f(&Otra::n);', 'f(p);'],
  ],
  ['int muchos(int, ...); template <class R, class A> void f(R (*x)(A));', ['f(muchos);', 'f(g);']],
  ['int muchos(int, ...); template <class R, class A> void f(R (*x)(A, ...));', ['f(muchos);', 'f(g);']],
  ['int s1(); int s2() noexcept; template <class T> void f(T (*x)() noexcept);', ['f(s1);', 'f(s2);']],
  ['int s1(); int s2() noexcept; template <class T> void f(T (*x)());', ['f(s1);', 'f(s2);']],
  ['int s1(); int s2() noexcept; template <class T> void f(T (&x)());', ['f(s1);', 'f(s2);']],
  [
    'enum class E { uno }; template <class T> void f(std::vector<T> x);',
    ['f(E::uno);', 'f(s);', 'f(nullptr);', 'f(par);'],
  ],
  ['template <class T> void f(T (&x)[4]);', ['f(a);', 'f(ca);']],
  [
    'template <int N> struct Num { }; extern Num<3> tres3; template <int N> void f(Num<N + 1> x);',
    ['f(tres3);', 'f<2>(tres3);'],
  ],
  [
    'template <int N> struct Num { }; extern Num<3> tres3; template <int N> void f(Num<N> x);',
    ['f<4>(tres3);', 'f<3>(tres3);', 'f(tres3);', 'f<int>(tres3);'],
  ],
  [
    'template <int N> struct Num { }; extern Num<3> tres3; template <class T> void f(T x, Num<3> y);',
    ['f(i, tres3);'],
  ],
  [
    'template <int N> struct Num { }; extern Num<3> tres3; template <class T> void f(T x, Num<4> y);',
    ['f(i, tres3);'],
  ],
  ['template <class T> void f(T x = 3);', ['f();', 'f<int>();', 'f(2.5);']],
  ['template <class T = int> void f(T x = 3);', ['f();', 'f(2.5);', 'f<double>();']],
  ['template <class T, class U = T *> void f(T x, U y = nullptr);', ['f(i);', 'f(i, p);', 'f(i, d);']],
  ['template <class T, class U = typename T::tipo> void f(T x);', ['f(i);']],
  [
    'template <class U, class T> U f(T x);',
    ['f<double>(i);', 'f(i);', 'f<int, double>(i);', 'f<int, double, char>(i);'],
  ],
  [
    'template <class T> void f(T x);',
    [
      'f<int &>(i);',
      'f<int &>(3);',
      'f<int &&>(3);',
      'f<const int>(3);',
      'f<int[3]>(a);',
      'f<int (double)>(g);',
      'f<void>(i);',
      'f<int *>(0);',
      'f<int *>(3);',
    ],
  ],
  ['template <class T> T f(T x);', ['f<int[3]>(a);', 'f<int (double)>(g);', 'f<int &>(i);']],
  [
    'template <class T> void f(T &x);',
    ['f<const int>(3);', 'f<int>(3);', 'f<void>(i);', 'f<int &&>(i);', 'f<const int>(i);', 'f<int>(ci);'],
  ],
  ['template <class T> void f(T &&x);', ['f<int>(i);', 'f<int &>(i);', 'f<int>(3);', 'f<const int &>(i);']],
  [
    'template <class T> void f(T *x);',
    [
      'f<int &>(p);',
      'f<void>(p);',
      'f(0);',
      'f(nullptr);',
      'f<int>(nullptr);',
      'f<int>(0);',
      'f<const int>(p);',
      'f(g);',
      'f<int>(pc);',
    ],
  ],
  ['template <class T, int N = 3> void f(T (&x)[N]);', ['f(a);']],
  ['template <class T, int N = 3> void f(T x);', ['f(a);', 'f<int *, 5>(a);']],
  ['template <class T, int N> void f(T (*x)[N]);', ['f(&a);', 'f(m);', 'f(a);']],
  ['template <class T> void f(T x, T *y);', ['f(i, p);', 'f(i, &ci);', 'f(ci, &ci);', 'f(i, &d);']],
  ['template <class T> void f(T (*x)(T));', ['f(g);']],
  ['double q(double); template <class T> void f(T (*x)(T));', ['f(q);']],
  ['template <class T> void f(T **x);', ['f(&p);', 'f(p);', 'f(&pc);']],
  ['template <class T> void f(const T **x);', ['f(&p);', 'f(&pc);']],
  ['template <class T> void f(const T *const *x);', ['f(&p);', 'f(&pc);']],
  ['template <class T> void f(volatile T *x);', ['f(p);', 'f(pc);']],
  ['template <class T> void f(T *const x);', ['f(p);', 'f(cp);']],
  ['template <class T> void f(T *const &x);', ['f(p);', 'f(cp);', 'f(a);']],
  ['template <class T> void f(T *&x);', ['f(p);', 'f(cp);', 'f(a);', 'f(&i);']],
  ['template <class T> void f(const T x);', ['f(i);', 'f(cp);']],
  ['void f(auto *x, auto y);', ['f(p, i);', 'f(i, i);']],
  ['void f(const auto &x, auto &&...xs);', ['f(i);', 'f(i, d, 3);']],
  ['void f(std::integral auto... xs);', ['f(i, 3L);', 'f(i, d);', 'f();']],
  ['void f(std::same_as<int> auto x);', ['f(i);', 'f(d);']],
  ['auto f(auto x) { return x; }', ['f(i);']],
  ['template <class T> auto f(T x) -> decltype(x + 1);', ['f(i);', 'f(d);', 'f(s);', 'f(p);']],
  ['template <class T> auto f(T x) -> T *;', ['f(i);', 'f<int &>(i);']],
  ['template <class T> decltype(*T()) f(T x);', ['f(p);', 'f(i);']],
  [
    'template <class T> void f(T x) requires requires (typename T::tipo y) { y; }; struct Con { using tipo = char; };',
    ['f(i);', 'f(Con{});'],
  ],
  ['template <class T> void f(T x) requires requires (T &y) { y = 3; };', ['f(i);', 'f(p);']],
  [
    'template <class T> concept Nada = true; template <Nada T> int f(T x); template <class T> long f(T x);',
    ['f(i);'],
  ],
  [
    'template <class T> concept Nunca = false; template <Nunca T> int f(T x); template <class T> long f(T x);',
    ['f(i);'],
  ],
  [
    'template <class T, class U> concept Mismo = std::same_as<T, U>; template <class T, Mismo<T> U> void f(T x, U y);',
    ['f(i, i);', 'f(i, d);'],
  ],
  [
    '',
    [
      'auto x;',
      'auto x(3, 4);',
      'auto x{1, 2};',
      'auto x{};',
      'auto x();',
      'auto x = {1, 2.5};',
      'auto x = {};',
      'auto x = nadie;',
      'auto x = g;',
      'auto &x = g;',
      'auto x[2] = {1, 2};',
      'auto x = s.n;',
      'auto &x = s.n;',
      'auto &x = 3;',
      'const auto &x = 3;',
      'auto &&x = 3;',
      'auto *x = &i;',
      'auto *x = i;',
      'auto *x = a;',
      'auto x = a;',
      'auto &x = a;',
      'auto (*x)(double) = g;',
      'auto (&x)[3] = a;',
      'decltype(auto) x = 3;',
      'decltype(auto) &x = i;',
      'const decltype(auto) x = i;',
      'decltype(auto) x = {1};',
      'decltype(auto) x = std::move(i);',
      'decltype(auto) x = a[0];',
      'decltype(auto) x = *p;',
      'decltype(auto) x = i + 1;',
      'decltype(auto) x = ri;',
      'std::integral auto x = 3;',
      'std::integral auto x = d;',
      'std::integral auto &x = i;',
      'std::same_as<int> decltype(auto) x = i;',
    ],
  ],
  [
    'template <class T> struct Caja { Caja(T); };',
    [
      'Caja c;',
      'Caja c = 3;',
      'Caja c{3};',
      'Caja c = {3};',
      'Caja c(3, 4);',
      'Caja c = nadie;',
      'const Caja c(3);',
      'Caja *c = nullptr;',
      'Caja &c = i;',
      'Caja<int> c(3);',
    ],
  ],
  ['template <class T = int> struct Caja { Caja(); Caja(T); };', ['Caja c;', 'Caja c{};', 'Caja c(2.5);']],
  ['template <class T> struct Caja { explicit Caja(T); };', ['Caja c = 3;', 'Caja c = {3};', 'Caja c{3};']],
  [
    'template <class T> struct Caja { Caja(T *); }; template <class T> Caja(T) -> Caja<T>;',
    ['Caja c(3);', 'Caja c(p);'],
  ],
  [
    'template <class T, int N> struct Caja { T x[N]; }; template <class T, class... Ts> Caja(T, Ts...) -> Caja<T, 1 + sizeof...(Ts)>;',
    ['Caja c{1, 2};'],
  ],
  [
    'template <class T> struct Caja { Caja(std::initializer_list<T>); Caja(T); };',
    ['Caja c{3};', 'Caja c(3);', 'Caja c{3, 4};'],
  ],
  [
    'template <class T, class U> struct Dos { T x; U y; };',
    ['Dos c{1, 2.5};', 'Dos c{1};', 'Dos c(1, 2.5);', 'Dos c{1, a};'],
  ],
  ['', ['std::pair x(1, 2.5);', 'std::vector x{1, 2};', 'std::array x{1, 2, 3};', 'std::vector<int> x{1};']],
];

/** Clases que heredan, que no se dejan copiar o que no se pueden usar, y métodos. */
const DE_CLASES: readonly (readonly [string, readonly string[]])[] = [
  ...[
    'class Caja { Caja(const Caja &); T x; }',
    'struct Caja { Caja(const Caja &); T x; }',
    'struct Caja { Caja(const Caja<T> &); T x; }',
    'struct Caja { Caja(const Caja<T> &) = delete; T x; }',
    'struct Caja { Caja(Caja &&); T x; }',
    'struct Caja { Caja(Caja &); T x; }',
    'struct Caja { explicit Caja(const Caja &); T x; }',
    'struct Caja { Caja(const volatile Caja &); T x; }',
    'struct Caja { Caja<T> *otra; T x; }',
    'struct Caja { Caja &operator=(Caja &&); T x; }',
    'struct Caja { Caja &operator=(const Caja &); T x; }',
  ].map(
    (clase) =>
      [
        `template <class T> ${clase}; extern Caja<int> k; extern const Caja<int> ck; extern volatile Caja<int> vk; template <class T> void f(T x);`,
        ['f(k);', 'f(ck);', 'f(vk);', 'f(std::move(k));'],
      ] as const,
  ),
  ...['V(const V &);', 'V(const volatile V &);', 'V(volatile V &);', 'explicit V(const V &);', 'int n;'].map(
    (dentro) =>
      [
        `struct V { ${dentro} }; extern V k; extern volatile V vk; template <class T> void f(T x);`,
        ['f(k);', 'f(vk);'],
      ] as const,
  ),
  ['template <class T> void f(T x); void f(int x) = delete;', ['f(3);', 'f(2.5);', "f('a');"]],
  ['template <class T> void f(T x) = delete; void f(int x);', ['f(3);', 'f(2.5);', "f('a');"]],
  ['template <class T> void f(T x) = delete;', ['f(3);']],
  ['template <class T> void f(T x) = delete; template <class T> void f(T *x);', ['f(3);', 'f(p);']],
  [
    'struct N { N(const N &) = delete; }; extern N n; template <class T> void f(T x);',
    [
      'f(n);',
      'f(std::move(n));',
      'f<N &>(n);',
      'f(&n);',
      'auto x = n;',
      'auto &x = n;',
      'decltype(auto) x = n;',
      'decltype(auto) x = (n);',
    ],
  ],
  [
    'struct N { N(const N &) = delete; }; extern N n; template <class T> void f(const T &x);',
    ['f(n);', 'f(std::move(n));'],
  ],
  [
    'struct N { N(const N &) = delete; }; struct Con { N n; }; extern Con n; template <class T> void f(T x);',
    ['f(n);', 'f(n.n);'],
  ],
  [
    'struct N { N(const N &) = delete; }; extern N n; template <class T> void f(T x); void f(const N &x);',
    ['f(n);'],
  ],
  ['struct N { N(const N &) = delete; }; extern N n; template <class T> void f(T x, N y);', ['f(3, n);']],
  [
    'struct M { M(M &&); }; extern M m1; extern const M cm; template <class T> void f(T x);',
    ['f(m1);', 'f(std::move(m1));', 'f(std::move(cm));', 'auto x = m1;', 'auto x = std::move(m1);'],
  ],
  [
    'struct M { M(M &); }; extern M m1; extern const M cm; template <class T> void f(T x);',
    ['f(m1);', 'f(std::move(m1));', 'f(cm);'],
  ],
  [
    'struct M { M(const M &); }; extern M m1; extern const M cm; template <class T> void f(T x);',
    ['f(m1);', 'f(std::move(m1));', 'f(cm);'],
  ],
  ['struct M { ~M() = delete; }; extern M m1; template <class T> void f(T x);', ['f(m1);', 'f(&m1);']],
  ['class M { M(const M &); }; extern M m1; template <class T> void f(T x);', ['f(m1);']],
  ['class M { ~M(); }; extern M m1; template <class T> void f(T x);', ['f(m1);']],
  [
    'struct A { virtual void m() = 0; }; extern A &n; template <class T> void f(T x);',
    ['f(n);', 'f(&n);', 'auto x = n;', 'auto &x = n;'],
  ],
  ['struct A { virtual void m() = 0; }; extern A &n; template <class T> T f(T &x);', ['f(n);']],
  [
    'struct A; extern A n; template <class T> void f(T x);',
    ['f(n);', 'f(&n);', 'auto x = n;', 'auto &x = n;'],
  ],
  ['struct A; extern A n; template <class T> void f(T &x);', ['f(n);']],
  ['struct A; extern A n; template <class T> T f(T &x);', ['f(n);']],
  ['struct A; extern A n; template <class T> void f(T x) requires (sizeof(T) > 1);', ['f(n);']],
  ['extern volatile S vs; template <class T> void f(T x);', ['f(vs);']],
  ['extern volatile int vi; template <class T> void f(T x);', ['f(vi);', 'auto x = vi;']],
  [
    'struct B { unsigned b : 3; int n; }; extern B b; template <class T> void f(T &x);',
    ['f(b.b);', 'f(b.n);', 'auto &x = b.b;', 'auto x = b.b;', 'auto &&x = b.b;'],
  ],
  ['struct B { unsigned b : 3; int n; }; extern B b; template <class T> void f(const T &x);', ['f(b.b);']],
  [
    'struct B { unsigned b : 3; int n; }; extern B b; template <class T> void f(T &&x);',
    ['f(b.b);', 'f(b.b + 1);'],
  ],
  [
    'struct B { unsigned b : 3; int n; }; extern B b; template <class T> void f(T x); template <class T> long f(T &x);',
    ['f(b.b);'],
  ],
  [
    'extern std::unique_ptr<int> u; template <class T> void f(T x);',
    ['f(u);', 'f(std::move(u));', 'auto x = u;', 'auto x = std::move(u);', 'auto &x = u;'],
  ],
  [
    'extern std::vector<std::unique_ptr<int>> u; template <class T> void f(T x);',
    ['f(u);', 'f(std::move(u));'],
  ],
  [
    'struct B { int n; void m(); }; struct D : B { }; extern D d2; template <class T> void f(T x);',
    ['f(d2.n);', 'f(d2);', 'f(&d2);'],
  ],
  [
    'struct B { int n; void m(); }; struct D : B { }; extern D d2; template <class T> void f(T x) requires requires { x.n; };',
    ['f(d2);'],
  ],
  [
    'struct B { int n; void m(); }; struct D : B { }; extern D d2; template <class T> void f(T x) requires requires { x.m(); };',
    ['f(d2);'],
  ],
  [
    'struct B { using tipo = int; }; struct D : B { }; extern D d2; template <class T> void f(T x, typename T::tipo y);',
    ['f(d2, 3);'],
  ],
  [
    'struct B { using tipo = int; }; struct D : B { }; extern D d2; template <class T> void f(T x) requires requires { typename T::tipo; };',
    ['f(d2);'],
  ],
  [
    'struct B { }; struct D : B { }; extern D d2; extern B b2; template <class T> void f(T x, const B &y);',
    ['f(3, d2);', 'f(3, b2);'],
  ],
  [
    'struct B { }; struct D : B { }; extern D *pd; extern B *pb; template <class T> void f(T x, const B *y);',
    ['f(3, pd);', 'f(3, pb);'],
  ],
  [
    'struct B { }; struct D : B { }; extern D *pd; template <class T> void f(T x) requires std::convertible_to<T, B *>;',
    ['f(pd);'],
  ],
  [
    'template <class T> struct B { }; struct D : B<int> { }; extern D d2; template <class T> void f(B<T> x);',
    ['f(d2);', 'f(s);'],
  ],
  [
    'template <class T> struct B { }; struct D : B<int> { }; extern D *pd; template <class T> void f(B<T> *x);',
    ['f(pd);', 'f(p);'],
  ],
  [
    'template <class T> struct B { }; template <class T> struct D : B<T> { }; extern D<int> d2; template <class T> void f(const B<T> &x);',
    ['f(d2);'],
  ],
  [
    'template <class T> struct B { }; struct D : B<int> { }; extern std::vector<D> d2; template <class T> void f(std::vector<B<T>> x);',
    ['f(d2);'],
  ],
  ['struct M { template <class T> void f(T x); };', ['i.f(3);', 'M{}.g(3);', 'M{}.f(3);']],
  ['template <class T> void f(T x);', ['v.push_back(3);', 'v.nada(3);']],
  [
    'template <class U> struct Caja { template <class T> void f(T x, U y); }; extern Caja<int> k;',
    ['k.f(3, 4);'],
  ],
  ['struct B { template <class T> void f(T x); }; struct D : B { }; extern D d2;', ['d2.f(3);']],
  ['class M { template <class Yo> void yo(this Yo &&yo); }; extern M m1;', ['m1.yo();']],
  ['struct M { template <class Yo> void yo(this Yo &&yo) = delete; }; extern M m1;', ['m1.yo();']],
  [
    'struct M { template <class Yo> void yo(this Yo yo); M(const M &) = delete; }; extern M m1;',
    ['m1.yo();'],
  ],
  ['template <class T> struct Caja { Caja(T) = delete; };', ['Caja c(3);']],
  ['template <class T> class Caja { Caja(T); };', ['Caja c(3);']],
  [
    'struct N { N(const N &) = delete; }; extern N n; template <class T> struct Caja { Caja(T); };',
    ['Caja c(n);', 'Caja c(&n);'],
  ],
  [
    'struct N { N(const N &) = delete; }; extern N n; template <class T> struct Caja { Caja(const T &); };',
    ['Caja c(n);'],
  ],
  [
    'template <class T> struct Caja { Caja(const Caja &) = delete; Caja(T); }; extern Caja<int> k; template <class T> void f(T x);',
    ['f(k);', 'f(std::move(k));', 'Caja c(k);', 'Caja c(3);'],
  ],
  [
    'template <class T> struct Caja { T x; }; struct N { N(const N &) = delete; }; extern Caja<int> k; extern Caja<N> kn; template <class T> void f(T x);',
    ['f(k);', 'f(kn);'],
  ],
  [
    'template <class T> struct Caja; template <class T> void f(T x); extern Caja<int> k;',
    ['f(k);', 'f(&k);'],
  ],
  [
    'template <class T, class U = T *> struct Caja { }; template <class T, class U> void f(Caja<T, U> x); extern Caja<int> k;',
    ['f(k);'],
  ],
  [
    'template <class T, class U = T *> struct Caja { }; template <class T> void f(Caja<T> x); extern Caja<int> k; extern Caja<int, int> k2;',
    ['f(k);', 'f(k2);'],
  ],
  ['template <class T, class A> void f(std::vector<T, A> x);', ['f(v);']],
  ['template <class C> void f(std::basic_string<C> x);', ['f(t);']],
  ['template <class T> void f(T x) requires requires { x.size(); };', ['f(v);', 'f(i);']],
  [
    'template <class T> void f(T x) requires requires { typename T::value_type; };',
    ['f(v);', 'f(i);', 'f(s);'],
  ],
  ['template <class T> void f(T x, typename T::value_type y);', ['f(v, 3);', 'f(i, 3);']],
  [
    'struct P { int n; bool operator==(const P &) const = default; }; extern P n; template <std::equality_comparable T> void f(T x);',
    ['f(n);', 'f(s);'],
  ],
  ['class P { int n; }; extern P n; template <class T> void f(T x) requires requires { x.n; };', ['f(n);']],
  [
    'template <class T> struct Caja { using tipo = T; }; template <class T> struct Caja<T *> { using tipo = long; }; template <class T> void f(T x, typename Caja<T>::tipo y);',
    ['f(p, 3L);', 'f(3, 4);'],
  ],
  ['extern int suelto[]; template <class T, int N> void f(T (&x)[N]);', ['f(suelto);']],
  ['extern int suelto[]; template <class T> void f(T (&x)[]);', ['f(suelto);', 'f(a);']],
  [
    'template <class T> void f(const T &x, const T &y);',
    ['f("a", "bc");', 'f("ab", "bc");', "f('a', L'a');", 'f(L"a", L"b");', 'f(u8"a", "a");'],
  ],
  [
    'enum Suelto { rojo }; enum class Junto : char { uno }; template <class T> void f(T x, int y);',
    ['f(rojo, rojo);', 'f(Junto::uno, Junto::uno);', 'f(rojo + 1, 3);'],
  ],
  ['template <class T> T f(T x);', ['f(f(3));', 'auto x = f(3);']],
];

/** Lo que queda de un tipo cuando no se sabe todo de él: miembros de una clase, alias y `decltype`. */
const DE_LO_QUE_NO_SE_SABE: readonly (readonly [string, readonly string[]])[] = [
  ['template <class T> typename T::value_type f(T x);', ['f(v);', 'f(cuatro);', 'f(i);']],
  ['template <class T> typename T::value_type & f(const T &x);', ['f(v);', 'f(vc);']],
  ['template <class T> std::vector<typename T::value_type> f(T &x);', ['f(v);', 'f(i);']],
  ['template <class T> typename std::vector<T>::value_type f(T x);', ['f(i);', 'f(s);', 'f<int &>(i);']],
  ['template <class T> typename std::vector<T>::size_type f(T x);', ['f(i);']],
  [
    'template <class T> typename std::iterator_traits<T>::value_type f(T x);',
    ['f(p);', 'f(pc);', 'f(i);', 'f(a);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> typename T::tipo & f(T &x);',
    ['f(con);', 'f(ccon);', 'f(s);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> typename T::Hija f(T x);',
    ['f(con);', 'f(s);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> typename T::Hija * f(T &x);',
    ['f(ccon);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> typename T::En f(T x);',
    ['f(con);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> typename T::m f(T x);',
    ['f(con);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> Dice<T> f(T x, typename T::tres y);',
    ['f(con, p);', 'f(con, a);', 'f(con, 3);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> Dice<T> f(T x, const typename T::tres y);',
    ['f(con, ca);'],
  ],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> Dice<T> f(T x, typename T::fun y);',
    ['f(con, g);', 'f(con, h);'],
  ],
  [
    'template <class T> struct Lleva { struct Den { T z; }; using otro = Den; enum En { e1 }; }; extern Lleva<int> lle; template <class T> typename T::Den f(T x);',
    ['f(lle);'],
  ],
  [
    'template <class T> struct Lleva { struct Den { T z; }; using otro = Den; enum En { e1 }; }; extern Lleva<int> lle; template <class T> typename T::otro f(T x);',
    ['f(lle);'],
  ],
  [
    'template <class T> struct Lleva { struct Den { T z; }; using otro = Den; enum En { e1 }; }; extern Lleva<int> lle; template <class T> typename T::En f(T x);',
    ['f(lle);'],
  ],
  [
    'template <class T> struct Lleva { struct Den { T z; }; using otro = Den; enum En { e1 }; }; extern Lleva<int> lle; template <class T> typename T::nada f(T x);',
    ['f(lle);'],
  ],
  [
    'template <class T> using Ar = T[3]; template <class T> void f(Ar<T> x);',
    ['f(a);', 'f(p);', 'f(pc);', 'f(i);'],
  ],
  [
    'template <class T> using Ar = T[3]; template <class T> void f(const Ar<T> x);',
    ['f(p);', 'f(pc);', 'f(ca);'],
  ],
  ['template <class T> using Ar = T[3]; template <class T> void f(Ar<T> *x);', ['f(m);', 'f(p);']],
  [
    'template <class T> using Ar = T[3]; template <class T> void f(T x); template <class T> int f(Ar<T> x);',
    ['f(p);', 'f(i);'],
  ],
  [
    'template <class T, int N> using Ar = T[N]; template <class T, int N> void f(const Ar<T, N> &x);',
    ['f(a);', 'f("ab");', 'f({1, 2});', 'f(p);'],
  ],
  ['template <class T> using Fu = int(T); template <class T> void f(Fu<T> x);', ['f(g);', 'f(i);']],
  [
    'struct Con { using tipo = int; using tres = int[3]; using fun = int(double); struct Hija { int z; }; enum En { uno }; int m; }; extern Con con; extern const Con ccon; template <class T> using Nada = void; template <class T> Nada<typename T::tipo> f(T x);',
    ['f(con);', 'f(s);', 'f(i);', 'f(v);'],
  ],
  [
    'template <class T> using Nada = void; template <class T> void f(Nada<int> *x, T y);',
    ['f(p, i);', 'f(nullptr, i);'],
  ],
  ['template <class T> using Nada = void; template <class T> Nada<T *> f(T &x);', ['f(i);', 'f<int &>(i);']],
  [
    'template <class T, class U> using Pri = T; template <class T, class U> void f(Pri<T, U> x, U y);',
    ['f(i, 2.5);'],
  ],
  [
    'template <class T, class U> using Pri = T *; template <class T> void f(Pri<T, int> x);',
    ['f(p);', 'f(i);'],
  ],
  [
    'template <class T> struct Caja { template <class I> Caja(I, I); }; template <class I> Caja(I, I) -> Caja<typename std::iterator_traits<I>::value_type>;',
    ['Caja c(p, p);', 'Caja c(pc, pc);', 'Caja c(i, i);', 'Caja c(p, i);'],
  ],
  [
    'template <class T> struct Caja { template <class C> Caja(const C &); }; template <class C> Caja(const C &) -> Caja<typename C::value_type>;',
    ['Caja c(v);', 'Caja c(i);'],
  ],
  [
    'template <class T> struct Caja { Caja(T); };',
    ['Caja c = Caja(3);', 'auto x = Caja(3);', 'Caja c = Caja{3};'],
  ],
  ['template <class T> void f(T x, decltype(sizeof(T)) y);', ['f(i, 3);', 'f(i, p);']],
  ['template <class T> void f(T x, decltype(x) y);', ['f(i, 3);', 'f(i, 2.5);', 'f(p, i);', 'f(s, s);']],
  ['template <class T> void f(T x, const decltype(x) &y);', ['f(i, 2.5);', 'f(i, s);']],
  ['template <class T> void f(T x, decltype((x)) y);', ['f(i, i);', 'f(i, 3);', 'f(i, ci);']],
  ['template <class T> void f(T x, decltype(*x) y);', ['f(p, i);', 'f(p, 3);', 'f(i, i);']],
  ['template <class T> void f(const T x, decltype(x) *y);', ['f(i, p);', 'f(i, pc);']],
  ['template <class T> void f(T x, std::vector<decltype(x)> y);', ['f(i, v);', 'f(d, v);']],
  [
    'template <class T, class U> void f(T x, U y, decltype(x + y) z);',
    ['f(i, d, 3);', 'f(p, i, p);', 'f(p, i, i);'],
  ],
  ['template <class T> std::vector<decltype(T{} + 1)> f(T x);', ['f(i);', 'f(d);']],
  ['template <class T> auto f(T x) -> std::vector<decltype(x + 1)>;', ['f(i);', 'f(s);']],
  ['template <class T> auto f(const T x) -> decltype((x));', ['f(i);', 'f(s);']],
];

/** Lo que una clase guarda dentro y no es público, y lo que solo pueden nombrar sus amigos. */
const CERRADA =
  'class Pa { using tipo = int; struct Den {}; int n; enum Color { rojo }; void h(); public: using abierto = int; int m; int size(); }; extern Pa pa;';
const DE_CADA =
  'struct Pb { using tipo = int; private: using otro = int; struct Den {}; protected: struct Pro {}; public: struct Pub {}; int n; }; class Hi : public Pb {}; class Hp : Pb {}; extern Pb pb; extern Hi hij; extern Hp hpr;';
const POR_DENTRO =
  'struct Fu { class De { public: using tipo = int; struct Ho {}; }; private: class Ce { public: using tipo = int; }; public: using sale = Ce; }; extern Fu fu; extern Fu::De de; extern Fu::sale ce;';
const EN_PLANTILLA =
  'template <class T> class Ca { using tipo = T; public: using abre = T; }; extern Ca<int> ca;';
const CON_TYPEDEF = 'class Td { typedef int tipo; public: typedef int si; }; extern Td td;';
const CON_AMIGOS =
  'class Pl { using tipo = int; public: template <class T> typename T::tipo mia(T x); }; extern Pl pl;';

const DE_ACCESO: readonly (readonly [string, readonly string[]])[] = [
  [`${CERRADA} template <class T> typename T::tipo f(T x);`, ['f(pa);', 'f<Pa>(pa);']],
  [`${CERRADA} template <class T> typename T::abierto f(T x);`, ['f(pa);']],
  // Nombrado sin pasar por el hueco. GCC 15 deja pasar los tres primeros, y la mesa dice que no lo sabe.
  [`${CERRADA} template <class T> void f(T x, Pa::tipo y);`, ['f(pa, 3);']],
  [`${CERRADA} template <class T> Pa::tipo f(T x);`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x, Pa::Den *y);`, ['f(pa, nullptr);']],
  [`${CERRADA} template <class T> void f(T x);`, ['f<Pa::tipo>(3);', 'f(static_cast<Pa::tipo>(3));']],
  [`${CERRADA} template <class T> void f(T x, Pa::abierto y);`, ['f(pa, 3);']],
  [`${CERRADA} template <class T> typename T::Den f(T x);`, ['f(pa);']],
  [`${CERRADA} template <class T> typename T::Color *f(T x);`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x, typename T::tipo y);`, ['f(pa, 3);']],
  [`${CERRADA} template <class T, class U = typename T::tipo> void f(T x);`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x) requires requires { typename T::tipo; };`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x) requires requires { x.n; };`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x) requires requires { x.h(); };`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x) requires requires { x.size(); };`, ['f(pa);']],
  [`${CERRADA} template <class T> void f(T x, decltype(x.n) y);`, ['f(pa, 3);']],
  [`${CERRADA} template <class T> auto f(T x) -> decltype(x.n);`, ['f(pa);']],
  [`${DE_CADA} template <class T> typename T::tipo f(T x);`, ['f(pb);', 'f(hij);', 'f(hpr);']],
  [`${DE_CADA} template <class T> typename T::otro f(T x);`, ['f(pb);', 'f(hij);']],
  [`${DE_CADA} template <class T> typename T::Den f(T x);`, ['f(pb);']],
  [`${DE_CADA} template <class T> typename T::Pro f(T x);`, ['f(pb);', 'f(hij);']],
  [`${DE_CADA} template <class T> typename T::Pub f(T x);`, ['f(pb);', 'f(hij);', 'f(hpr);']],
  [`${POR_DENTRO} template <class T> typename T::tipo f(T x);`, ['f(de);', 'f(ce);']],
  [`${POR_DENTRO} template <class T> typename T::Ho f(T x);`, ['f(de);']],
  [`${POR_DENTRO} template <class T> typename T::Ce::tipo f(T x);`, ['f(fu);']],
  [`${POR_DENTRO} template <class T> typename T::De::tipo f(T x);`, ['f(fu);']],
  [`${POR_DENTRO} template <class T> typename T::sale::tipo f(T x);`, ['f(fu);']],
  [`${EN_PLANTILLA} template <class T> typename T::tipo f(T x);`, ['f(ca);']],
  [`${EN_PLANTILLA} template <class T> typename Ca<T>::tipo f(T x);`, ['f(i);']],
  [`${EN_PLANTILLA} template <class T> typename Ca<T>::abre f(T x);`, ['f(i);']],
  [`${CON_TYPEDEF} template <class T> typename T::tipo f(T x);`, ['f(td);']],
  [`${CON_TYPEDEF} template <class T> typename T::si f(T x);`, ['f(td);']],
  [`${CON_AMIGOS} template <class T> typename T::tipo f(T x);`, ['f(pl);']],
  [
    'struct Con { using tipo = int; }; extern Con con;',
    ['decltype(con)::tipo x = 3;', 'decltype(v)::value_type x = 3;'],
  ],
  // Los dos ejemplos que encontraron las propiedades en la CI, y el hueco corriente dentro de un paquete.
  ['template <class... Ts> void f(Ts... xs);', ['f<double, int>(2.5, i, d);']],
  [
    'template <class T, class U, class... Ts> void f(T &&t, U u, Ts &&... xs);',
    ['f<double, int>(2.5, i, i);'],
  ],
  [
    'template <class A, class B> struct Par { A a; B b; }; template <class A, class B> using Vuelta = Par<B, A>; extern Par<int, char> par; template <class T, class U> void f(Vuelta<T, U> x);',
    ['f(par);', 'f<char>(par);', 'f<char, int>(par);', 'f<int, char>(par);'],
  ],
  [
    'template <class A, class B> struct Par { A a; B b; }; extern Par<int, char> uno; extern Par<int, double> otro; extern Par<double, char> mal; template <class T, class... Ts> void f(Par<T, Ts>... xs);',
    ['f(uno, otro);', 'f(uno, mal);', 'f(uno);'],
  ],
];

const TEXTOS = 'extern std::string cad; extern std::string_view vis; extern std::nullptr_t nada;';
const DOS = (una: string, otra: string): string =>
  `${TEXTOS} template <class T> int f(T x, ${una} y); template <class T> long f(T x, ${otra} y);`;

/** `nullptr` y los textos de la biblioteca: qué se convierte solo, qué no, y a quién se prefiere. */
const DE_NULLPTR_Y_LOS_TEXTOS: readonly (readonly [string, readonly string[]])[] = [
  [DOS('int *', 'std::string'), ['f(i, nullptr);', 'f(i, nada);', 'f(i, 0);', 'f(i, "hola");']],
  [DOS('bool', 'int *'), ['f(i, nada);', 'f(i, nullptr);', 'f(i, p);', 'f(i, true);', 'f(i, 0);']],
  ['template <class T> void f(T x, bool y);', ['f(i, nullptr);', 'f(i, p);']],
  ['template <class T> void f(T x, const bool &y);', ['f(i, nullptr);', 'f(i, p);']],
  ['template <class T> void f(T x, int y);', ['f(i, nullptr);']],
  ['template <class T> void f(T x, std::byte y);', ['f(i, i);', 'f(i, nullptr);']],
  [
    'template <class T> void f(T x, std::nullptr_t y);',
    ['f(i, nullptr);', 'f(i, 0);', 'f(i, i);', 'f(i, p);'],
  ],
  [
    'struct P { P(int *); }; template <class T> int f(T x, P y); template <class T> long f(T x, bool y);',
    ['f(i, nullptr);', 'f(i, p);'],
  ],
  ['struct P { P(bool); }; template <class T> void f(T x, P y);', ['f(i, nullptr);', 'f(i, p);']],
  [
    DOS('std::string_view', 'bool'),
    ['f(i, "hola");', 'f(i, cad);', 'f(i, vis);', 'f(i, pc);', 'f(i, true);'],
  ],
  [
    DOS('std::string', 'std::string_view'),
    ['f(i, "hola");', 'f(i, cad);', 'f(i, vis);', 'f(i, pc);', 'f(i, nullptr);', 'f(i, 0);'],
  ],
  [DOS('const std::string &', 'std::string_view'), ['f(i, "hola");', 'f(i, cad);', 'f(i, vis);']],
  [DOS('std::string &&', 'const std::string &'), ['f(i, "hola");', 'f(i, cad);', 'f(i, std::move(cad));']],
  [DOS('const std::string_view &', 'std::string_view'), ['f(i, "hola");', 'f(i, cad);']],
  [
    `${TEXTOS} template <class T> int f(T x, std::string y); template <class T> long f(T x, ...);`,
    ['f(i, vis);', 'f(i, 7);', "f(i, 'a');", 'f(i, nada);', 'f(i, 0);'],
  ],
  [
    `${TEXTOS} template <class T> void f(T x, std::string y);`,
    ['f(i, nullptr);', 'f(i, nada);', 'f(i, 0);', 'f(i, i);', 'f(i, d);'],
  ],
  [
    `${TEXTOS} template <class T> void f(T x, std::string_view y);`,
    ['f(i, nullptr);', 'f(i, 0);', 'f(i, i);', 'f(i, s);'],
  ],
  [
    `${TEXTOS} template <class T> void f(T x, std::string &y);`,
    ['f(i, nullptr);', 'f(i, "hola");', 'f(i, cad);', 'f(i, vis);'],
  ],
  [`${TEXTOS} template <class T> void f(T x, std::string_view &y);`, ['f(i, cad);', 'f(i, vis);']],
  [
    `${TEXTOS} template <class T> void f(T x, std::string_view &&y);`,
    ['f(i, cad);', 'f(i, vis);', 'f(i, std::move(vis));'],
  ],
  [
    `${TEXTOS} template <class T> void f(T x, const char *y);`,
    ['f(i, cad);', 'f(i, vis);', 'f(i, nullptr);'],
  ],
  [
    `${TEXTOS} struct P { P(std::string_view); }; template <class T> void f(T x, P y);`,
    ['f(i, vis);', 'f(i, cad);', 'f(i, "hola");'],
  ],
  [
    `${TEXTOS} template <class T> void f(std::initializer_list<std::string_view> x, T y);`,
    ['f({"a", "b"}, i);', 'f({"a", cad, vis}, i);', 'f({"a", 7}, i);', 'f({"a", nullptr}, i);'],
  ],
  [
    `${TEXTOS} template <class T> void f(std::initializer_list<std::string> x, T y);`,
    ['f({"a", "b"}, i);', 'f({"a", vis}, i);', 'f({"a", 0}, i);'],
  ],
  ['template <class T> void f(T x, const volatile int &y);', ['f(i, i);', 'f(i, vi);', 'f(i, 3);']],
  ['template <class T> void f(T x, const int &y);', ['f(i, vi);', 'f(i, ci);']],
  ['template <class T> void f(T x, int *const &y);', ['f(i, p);', 'f(i, pc);']],
];

const queEs = (linea: string): Caso['que'] =>
  /^(?:const )?[A-Z]\w* c\b/u.test(linea) ? 'clase' : /\bauto\b/u.test(linea) ? 'variable' : 'llamada';

const deUnGrupo = ([cabecera, lineas]: readonly [string, readonly string[]]): readonly Caso[] =>
  lineas.map((linea) => ({
    cabecera: [
      ...loQueUsa(/\bS\b/u.test(cabecera) ? `S ${linea}` : linea),
      ...(cabecera === '' ? [] : [cabecera]),
    ],
    linea,
    que: queEs(linea),
  }));

export const LINEAS: readonly Caso[] = [
  ...GRUPOS.flatMap(deUnGrupo),
  ...escenas.flatMap(({ configuracion, comparar }) =>
    [configuracion, comparar?.configuracion].flatMap((una) =>
      una?.actividad === 'encajar'
        ? [{ cabecera: una.cabecera.split('\n'), linea: una.linea, que: queEs(una.linea) }]
        : [],
    ),
  ),
  ...DE_CONDICIONES.flatMap(deUnGrupo),
  ...DE_LA_REVISION.flatMap(deUnGrupo),
  ...DE_LOS_BORDES.flatMap(deUnGrupo),
  ...DE_CLASES.flatMap(deUnGrupo),
  ...DE_LO_QUE_NO_SE_SABE.flatMap(deUnGrupo),
  ...DE_ACCESO.flatMap(deUnGrupo),
  ...DE_NULLPTR_Y_LOS_TEXTOS.flatMap(deUnGrupo),
];

/** Una línea suelta con lo que necesita, para probarla aparte. */
export const conLoSuyo = (propia: string, linea: string): string =>
  [...loQueUsa(linea), propia].filter((una) => una !== '').join('\n');
