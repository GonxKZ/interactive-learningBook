/**
 * Un catálogo de textos que recorre la gramática que entiende el analizador, sus errores y lo que deja
 * fuera a propósito. `contrastar.ts` comprueba con Clang y GCC lo que aquí se espera de cada uno.
 */
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';

/** `fuera`: el lenguaje lo admite y el analizador avisa de que no lo lee. */
export type Espera = 'bien' | 'mal' | 'fuera';

export interface Ejemplo {
  readonly que: string;
  readonly texto: string;
  readonly lenguaje: Lenguaje;
  readonly espera: Espera;
  /** Va dentro de una función: tiene expresiones sueltas. */
  readonly enBloque: boolean;
}

const lista =
  (lenguaje: Lenguaje, espera: Espera, enBloque = false) =>
  (ejemplos: Readonly<Record<string, string>>): Ejemplo[] =>
    Object.entries(ejemplos).map(([que, texto]) => ({ que, texto, lenguaje, espera, enBloque }));

/** Textos que se explican solos: el nombre de cada uno es él mismo. */
export const textos =
  (lenguaje: Lenguaje, espera: Espera, enBloque = false) =>
  (cuales: readonly string[]): Ejemplo[] =>
    cuales.map((texto) => ({ que: texto, texto, lenguaje, espera, enBloque }));

const EN_CPP = lista(
  'cpp',
  'bien',
)({
  'los tipos fundamentales': `bool a; char b; signed char c; unsigned char d; char8_t e; char16_t f; char32_t g; wchar_t h;
short i; short int j; signed short k; signed short int l; unsigned short m; unsigned short int n;
int o; signed p; signed int q; unsigned r; unsigned int s;`,
  'los tipos fundamentales largos': `long a; long int b; signed long c; signed long int d; unsigned long e; unsigned long int f;
long long g; long long int h; signed long long i; signed long long int j; unsigned long long k; unsigned long long int l;
float m; double n; long double o;`,
  'los números': `int a = 0x1F, b = 0b101, c = 017, d = 1'000'000, e = 5; unsigned f = 5u; unsigned long g = 5ul;
long long h = 5LL; double i = 1.5e+3, j = 1e-3, k = 0x1.8p+2, l = .5, m = 1., n = 0x1p-3, o = 2E+5; float p = 1.5f;`,
  'los números que dan tamaño': `const int n = 3; extern int a[0x10], b[0b11], c[1'0], d[017], e[5u], f[n + 1], g[(n)], h[n * 2 - 1],
i[7 / 2], j[7 % 4], k[1 << 3], l[+3], m[- -3], o['a'], p[sizeof(int)], q[true ? 2 : 3], r[2 & 3], s[n > 2 ? 4 : 5], t[n < 2 ? 4 : 5], u[(n >= 3) + (n <= 3) + (n == 3) + (n != 4)], v[(n && 1) + (0 || n) + !0], w[6 | 1], x[6 ^ 1], y[256 >> 4], z[' '], aa['~'], ab['['], ac[u8']'], ad[true];`,
  'las cadenas y sus prefijos': `const char8_t a[] = u8"a߿ࠀ￿𐀀"; const char16_t b[] = u"a￿𐀀";
const char32_t c[] = U"ñ😀"; const wchar_t d[] = L"ñ😀"; const char e[] = "\\101\\x41\\\\n\\"";
const char f[] = "uno" "dos"; const char g[] = ""; const char h[] = "au\\0"; const char i[] = "\\1234";`,
  'los caracteres': `char a = 'a', b = '\\n', c = '\\'', d = '\\x41'; wchar_t e = L'a'; char16_t f = u'a'; char32_t g = U'a'; char8_t h = u8'a';`,
  'los comentarios y las líneas del preprocesador': `int a; // uno
/* dos */ int /* tres
cuatro */ b;
/**/int c;/*/ int d; */ int e;`,
  'los valores iniciales': `int a(3); int b{3}; int c = {3}; int d{}; int* e = nullptr; bool f = true, g = false; int h[2] = {1, 2}, i[]{1, 2, 3}, j[3] = {}, k[2][2] = {{1, 2}, {3, 4}};`,
  'punteros, referencias y calificadores': `int a; int* b; int** c; int* const d = &a; const int* const* volatile e; int const volatile f = 1; int volatile* const g = &a;
int& h = a; const int& i = 3; int&& j = 3; int*& k = b; int* const& l = b; volatile int m;`,
  'arrays, funciones y paréntesis': `extern int a[2][3], *b[4], (*c)[5], (&d)[6], (*(*e)[7])(int), (f), ((*g)), (*(h))[2]; int i(), j(void), (k)(int), (*l(int))[3], (&m())(char);`,
  'los parámetros': `void f(int a, const int b, int c[], int d[3], int e[2][3], int g(int), int (*h)(int), int, int*, int[], int(int), ...);
void i(...); void j(int a = 1, int b = (2, 3), int* c = {}, int d = 1 < 2);`,
  'calificar una función': `struct S { void a() const; void b() volatile; void c() const volatile&; void d() &&; void e() & noexcept; void f() const noexcept(true); void g() noexcept(false); void h() noexcept(sizeof(int) == 4); };
void i() noexcept; void (*j)() noexcept; using F = void() const; using G = void() &;`,
  'el retorno final': `auto f() -> int; auto g(int a) -> int (*)[3]; auto h(int a) noexcept -> decltype(a); auto i() -> const int*; struct S { auto j() const -> int&; };`,
  'punteros a miembro': `struct S { int n; int f(int) const; }; int S::*a = &S::n; int (S::*b)(int) const = &S::f; int S::*const c = nullptr; int S::* S::*d; ::S e; ::S* g; int (S::*h[2])(int) const; int ::S::*i;`,
  'alias y typedef': `using Entero = int; typedef int *Puntero, Fila[3]; typedef int Fn(double); using PFn = int (*)(int); using R = int&; using RR = R&&; using C = const Entero;
Entero a; Puntero b; const Puntero c = 0; Fila d; Fn e; PFn f; extern RR g; C h = 1; Fila* i; extern Fila& j; Fn* k;`,
  'los que hablan del nombre': `static int a; extern int b; thread_local int c; static thread_local int d; inline int e = 1; constexpr int f = 1; constinit int g = 1;
constexpr int h(); consteval int i(); inline static int j();
struct S { explicit S(int); virtual void k(); mutable int l; static int m; friend void n(S); virtual ~S(); static constexpr int o = 2; };`,
  'los atributos': `[[nodiscard]] int a(); [[maybe_unused]] int b; int c [[maybe_unused]]; alignas(8) int d; alignas(double) int e; struct [[deprecated]] D; [[gnu::const]] [[nodiscard("motivo")]] int f([[maybe_unused]] int x); void g() [[gnu::cold]]; enum class [[nodiscard]] E; int v[3] [[]], *[[]] p, (*[[]] q)[2] = nullptr, h [[nodiscard]](int); enum F { uno [[maybe_unused]], dos [[deprecated]] = 3 };`,
  'las clases': `struct A { int x; }; struct B : A { int y; }; class C : public A, private virtual B { public: int z; protected: int w; private: int v; C(); }; union U { int i; float f; }; struct D; class E; union V; struct A a; class C* c; struct D* d; struct { int n; } e; struct F { struct G { int m; } g; G* h; }; F::G k; struct N { struct N* otro; struct M* m; }; M* l; struct P { struct M; M* m; struct D { int n; } d; }; P::M* q; P::D r; D* s; struct Q final { int n; }; class R final : public A {};`,
  'los constructores y los destructores': `struct S { S(); S(int); S(const S&); S(S&&) noexcept; explicit S(char, int = 0); ~S(); int n; }; struct T { T() = default; T(const T&) = delete; ~T() = default; }; struct U { U() : n(1), m{2} {} int n, m; };`,
  'definir fuera de la clase': `struct S { int f(); static int n; ~S(); S(); }; int S::f() { return 1; } int S::n = 3; int g = S::n; S::S() {} S::~S() {} struct T { T(int); int h() const &; ~T(); static const int m; struct U { U(); }; int k; }; T::T(int a) : k(a) {} int T::h() const & { return 1; } const int T::m = 2; T::U::U() = default; T::~T() = default; template <class A> struct V { V(); ~V(); A n; }; template <class A> V<A>::V() : n{} {} template <class A> V<A>::~V() {} template <class A, class B> struct W { int f(); static A n; }; template <class A, class B> int W<A, B>::f() { return 1; } template <class A, class B> A W < A , B > :: n = 0;`,
  'los cuerpos se saltan': `int f() { return 1; } int g(int a) { if (a) { return 2; } return 3; } struct S { int h() { return (1); } int i() const { return 1; } virtual int j() = 0; int k; }; int l; int* m() { return 0; } const int& n(int& a) { return a; } int (*o(int))[3] { return nullptr; } int (p)() { return 1; } int (*q)() {nullptr}; struct T { virtual int* a() = 0; virtual int (&b())[2] = 0; T& c() { return *this; } T& operator=(const T&) = default; };`,
  'los operadores': `struct S { S& operator=(const S&); int operator()(int, int); int operator[](int); bool operator==(const S&) const; S operator+(S); S operator++(int); S& operator++(); int operator,(int); S* operator->(); void* operator new(std::size_t); void operator delete(void*); bool operator!(); }; S operator-(S, S); bool operator<(S, S);`,
  'las enumeraciones': `enum E { uno, dos = 2, tres, }; enum class F : unsigned char { a, b = 1 << 2 }; enum struct G { c }; enum H : int; enum class I; E d = uno; F e = F::a; enum E f; extern int g[dos], h[tres]; struct J { enum { j = 4, k } l; int m[k]; }; extern int n[J::k];`,
  'decltype y auto': `int a = 1; decltype(a) b = a; decltype((a)) c = a; decltype(a + 1) d = 2; decltype(auto) e = (a); auto f = a; const auto& g = a; auto* h = &a; auto&& i = 3; auto j(int); decltype(auto) k(); decltype(a)* l; const decltype( a ) m = 1; decltype(b) n;`,
  'las plantillas': `template <class T> void f(T a, T& b, const T& c, T&& d, T* e); template <typename T, int N = 3, class U = int> int g(T (&a)[N]); template <class T> struct Caja { T n; void meter(T&& x); template <class U> void otra(U&& u); Caja* c; }; Caja<int> a; Caja<Caja<int>> b; Caja<int>* c; template <class T> using P = T*; P<int> d; template <class T> T e; template <typename, class...> void h(); template <int> struct I; template <class T, class> void j();`,
  'los paquetes': `template <class... Ts> void f(Ts... a); template <class... Ts> void g(Ts&&... a); template <class... Ts> void h(const Ts&...); template <int... N> void i(int (&...a)[N]); template <class... Ts> void j(Ts (*...a)(int)); void k(auto... a); void l(int...); template <class T> void m(T...); template <class T, class... U> void n(T, U..., ...); template <class... Ts> struct Tupla { int a[sizeof...(Ts) + 1]; }; template <class T> void o(T* ...);`,
  'los conceptos y las condiciones': `template <class T> concept Vale = sizeof(T) > 1; template <class T> concept Suma = requires(T a) { a + a; }; template <Vale T> void f(T); template <class T> requires Vale<T> && Suma<T> void g(T); template <class T> void h(T) requires Vale<T>; void i(Vale auto a); std::integral auto j = 1; template <std::integral T> T k(); template <class T> requires (sizeof(T) == 4) || Vale<T> struct S; template <std::integral... T> void l(T...); template <class T> concept Doble = Vale<T> && requires { sizeof(T); };`,
  'el parámetro del objeto': `struct S { void f(this S& yo); void g(this const S& yo, int a); template <class Yo> void h(this Yo&& yo); void i(this auto yo); };`,
  'la biblioteca': `std::string a; std::vector<int> b; std::vector<std::vector<int>> c; std::map<int, std::vector<int>> d; std::size_t e; size_t f; std::uint8_t g; int64_t h; std::unique_ptr<int[]> i; std::function<int(int)> j; const std::string& k = a; std::array<int, 3> l; std::pair<int (*)(int), char> m; std::array<int, (4 > 2)> n;`,
  'los nombres traídos': `using std::string; using namespace std; string a; vector<int> b; using std::vector; vector<int> c;`,
  'nombres que dependen de una plantilla': `template <class T> void f(typename T::type a, typename T::template otra<int> b); template <class T> struct S { typename T::type n; using X = typename T::type; X x; typename std::vector<T>::iterator i; };`,
  'nombres con ámbito': `struct S { struct T { int n; }; using E = int; static int c; enum { rojo }; }; S::T a; S::E b; const S::T* d; int e = S::c; int g = S::rojo; ::S::T h; int S::T::*i; int S::c = 2; struct U { struct V { struct W { using X = char; }; W w; }; U::V v; using Y = V::W::X; Y y; V::W::X z; }; U::V::W::X j; U::Y k; U::V::W l;`,
  'enlazar con C': `extern "C" int f(int); extern "C" int g; extern "C++" void h();`,
  'nombres con otros alfabetos y palabras de C': `int _a, a_1, ñandú, 变量, 𝒳, a·b; int restrict, *typeof;`,
});

const EN_BLOQUE = lista(
  'cpp',
  'bien',
  true,
)({
  'la aritmética y su orden': `int a = 1, b = 2, c[3] = {}; int d = a + b * 3 - 4 / 2 % 5; int e = (a, b), f = a ? b : a ? 3 : 4; bool g = a < b && b > a || !a; int h = a << 2 | b >> 1 & 3 ^ 4; bool i = a <= b, j = a >= b, k = a == b, l = a != b; int m = -a, n = +a, o = ~a, p = *c, q = c[1], r = a++ + ++b - b-- - --a; int s = a - b - c[0]; bool t = (a > b) == false;`,
  'las asignaciones': `int a = 1, b = 2; a = b; a = b = 3; a += 1; a -= 1; a *= 2; a /= 2; a %= 2; a &= 1; a |= 1; a ^= 1; a <<= 1; a >>= 1; a = 1, b = 2; (a) = 3; int c = (a = 2);`,
  'los moldes': `double d = 2.5; int a = (int)d, b = int(d), c = int{3}, e = static_cast<int>(d), *f = const_cast<int*>(&a); long g = reinterpret_cast<long>(f); int h = (int)-d, i = (int)+d, j = (int)~a, k = (int)!a, l = (int)*f, m = (int)(d), n = (int)++a, o = (int)--a; void* p = (void*)&a; int q = (int)d + 1, r = (int)(d) * 2, s = unsigned(3), t = int(); unsigned long u = (unsigned long)a;`,
  'moldes con paréntesis dentro':
    `int a = 1; auto b = (int (*)(int))nullptr; auto c = (int (*)[3])&a; auto d = static_cast<int (*)(int)>(nullptr); int e = (int)(a)(+1) ? 1 : 2;`.replace(
      ' int e = (int)(a)(+1) ? 1 : 2;',
      '',
    ),
  'los tamaños': `int a = 1, b[3]; auto c = sizeof(int), d = sizeof a, e = sizeof(a), f = sizeof b[0], g = alignof(int), h = sizeof(int*), i = sizeof(a) + 1, k = sizeof(int[3]) / sizeof(int); bool j = noexcept(a), l = noexcept(a + 1);`,
  'miembros, llamadas y corchetes': `struct S { int n; S* s; int f(int = 0) { return 1; } S& g() { return *this; } int v[2]; } s; S* p = &s; int a = s.n, b = p->n, c = s.f(), d = p->f(1), e = p->s->s->n, h = s.g().g().v[1], i = (*p).n; int S::*m = &S::n; int j = s.*m, k = p->*m, l = (&s)->n; (*p).f(2); p->g().n = 3;`,
  'las lambdas': `int x = 1; auto f = [](int y) mutable noexcept -> int { return y; }; auto g = [x] { return x; }; auto h = [&, z = 2](auto... a) { return z; }; auto i = [=]() -> int* { return nullptr; }; int j = 3;`,
  'los que declaran y los que no': `struct T { int n; }; int x = 2, y = 3; T * a; T (b); T c, d(); x * y; x & y; x && y; (x); x; T e(T()); x < y; int z(0);`,
  'T * x con T variable': `int T = 2, x = 3; T * x; T & x; T && x; T (x), x;`.replace(' T (x), x;', ''),
  'las plantillas dentro de una expresión': `std::vector<int> v; int a = std::vector<int>{1, 2}.size() > 1, b = std::max<int>(1, 2), c = std::array<int, 2>{1, 2}[1]; auto d = std::move(v); bool e = std::is_same_v<int, const int>, f = a < b; auto g = std::forward<int&>(a); auto h = std::make_unique<int>(3); int* i = h.get();`,
  'los literales': `auto a = 'a'; auto b = "a" "b"; auto c = nullptr; auto d = true; auto e = 0x1F; auto f = 1.5; auto g = 0x1p3; auto h = 1e5; auto i = 0; auto j = L"a"; auto k = 0xe; auto l = 1.f;`,
  'los conceptos como valores': `bool a = std::integral<int>, b = requires { sizeof(int); }, c = requires(int x) { x + 1; } && true;`,
});

const EN_C = lista(
  'c',
  'bien',
)({
  'los tipos que solo tiene C': `_Bool a; _Complex float b; _Complex double c; long _Complex double d; _BitInt(7) e; unsigned _BitInt( 8 ) f; signed _BitInt(9) g; _BitInt(12) unsigned h; bool i;`,
  'struct, union y enum con su palabra': `struct S { int n; struct S *otra; }; struct S a; enum G { siete = 7, ocho }; int g8[ocho]; struct H { struct I { int n; } i; struct J *j; }; struct I k; struct J *l; union U { int i; float f; } b; enum E { uno, dos } c; enum E d; struct T; struct T *e; typedef struct { int x; } P; P f; typedef struct S S; S g; const struct S *h; extern int i[dos];`,
  'restrict, static y const en los corchetes': `void f(int n, int a[static 3], int b[const n], int c[static const 2], int d[restrict], int e[const static 2], int (*g)[*], int h[n], int i[*]); extern char *restrict j; int *restrict const k; void l(int *restrict a);`,
  'las funciones de C':
    `int f(); int g(void); int h(int, ...); static inline int i(int a); extern int j(int (*)(int)); _Noreturn void k(void); int l(int a[2][3]); register int *m(void);`.replace(
      ' register int *m(void);',
      '',
    ),
  'typeof y las alineaciones': `int a; typeof(a) b; typeof(int *) c; typeof_unqual(a) d; typeof((a)) e; _Alignas(8) int f; alignas(16) int g; _Thread_local int h; thread_local int i; typeof(a + 1) j; const volatile int k = 1; typeof(k) l = 2; typeof_unqual(k) m; typeof_unqual(const int[2]) n; typeof_unqual(_Atomic int) o; typeof(int[3]) p;`,
  'los atómicos': `_Atomic int a; _Atomic(int) b; int *_Atomic c; _Atomic(int *) d;`,
  'los nombres que en C++ son palabras': `int class, template, this, new, operator, using, concept, private; int *final;`,
  'los valores iniciales de C': `int a = {1}; int b[3] = {1, 2}; struct S { int x, y; } c = {1, 2}; int d = (int)2.5; int *e = &(int){3}; struct S *f = &(struct S){1, 2}; char g[] = "hola"; int h = sizeof(int) + _Alignof(double) + alignof(int); void *i = nullptr; int j = sizeof(struct S); auto k = 3; constexpr int l = 2; int m[l];`,
  'definir una función de C': `int f(int a) { return a; } int g(void) { { } return 0; } int h;`,
  'los que solo se anuncian': `extern void a; struct S; extern struct S b; struct S; struct S { int n; }; int c[]; typedef int T, *U; T d; U e;`,
});

const C_EN_BLOQUE = lista(
  'c',
  'bien',
  true,
)({
  'las expresiones de C':
    `struct S { int n; } s = {1}, *p = &s; int a = 1; a = s.n + p->n; a += (int)2.5; a ? 1 : 2; int b = _Alignof(int), c = (a, 2); int d[2] = {1, 2}; d[0] = d[1]; *d = 3; !a; ~a; a++; --a; sizeof a; (void)a; (int)a; const char *e = u8"a"; int f = 'ab', g = (char)65; a * b; (a) * b;`.replace(
      ` const char *e = u8"a"; int f = 'ab',`,
      ' int',
    ),
  'typedef frente a variable en C': `typedef int T; T * a; T b = 1; int T2 = 3, x = 2; T2 * x; (T)x; (T)-x; sizeof(T); (T)(x);`,
});

const MAL_EN_CPP = lista(
  'cpp',
  'mal',
)({
  'falta el nombre tras el asterisco': `int *;`,
  'falta el nombre tras el ampersand': `int &;`,
  'falta el nombre tras dos ampersand': `int &&;`,
  'falta el nombre en un paréntesis': `int (*);`,
  'falta el nombre tras una coma': `int a, ;`,
  'falta el nombre tras un número': `int 3;`,
  'falta el punto y coma': `int a int b;`,
  'falta el punto y coma al final': `int a`,
  'falta cerrar un paréntesis': `int (*a;`,
  'falta cerrar un corchete': `int a[3;`,
  'falta cerrar los parámetros': `int f(int a;`,
  'los parámetros sin acabar': `int f(int a, int`,
  'los parámetros sin empezar': `int f(`,
  'falta un parámetro': `int f(int, );`,
  'falta un parámetro al principio': `int f(, int);`,
  'falta el valor': `int a = ; int b;`,
  'falta un operando': `int a = 1 + ; int b;`,
  'falta el tamaño': `int a[]; int b;`,
  'falta cerrar la lista del valor': `int a[] = {1, 2; int b;`,
  'sobra un paréntesis': `int a); int b;`,
  'sobra una llave': `int a; } int b;`,
  'dos tipos': `struct S {}; int S a; S int b;`,
  'dos tipos con nombre': `struct S {}; struct T {}; S T a;`,
  'palabras que no se juntan': `long long long a; unsigned double b; short long c; signed unsigned d;`,
  'solo calificadores': `const a = 3; static b;`,
  'un tipo que no existe': `foo a; foo b(int); foo *c; int d;`,
  'el calificador repetido': `const const int a = 1; int *const const b = 0;`,
  'calificar una referencia': `int a; int & const b = a; int && volatile c = 1;`,
  'referencia a referencia': `int a; int & &b = a; int &*c;`,
  'array de referencias': `extern int &a[3];`,
  'array de funciones': `int a[3](int);`,
  'array de void': `extern void a[3];`,
  'función que devuelve un array': `int a()[3];`,
  'función que devuelve una función': `int a()();`,
  'array sin su segundo tamaño': `extern int a[2][];`,
  'array vacío o negativo': `extern int a[0]; extern int b[-1]; extern int c[1 - 1]; extern int d[1 / 0]; extern int e[1 % 0];`,
  'variables imposibles': `void a; int &b; const int c; void d(void, int); void e(int, void); void g(void x);`,
  'miembros imposibles': `struct S { void a; int b[]; int c(void) const &; static void d() const; struct Q e; }; int f() const;`,
  'el puntero a miembro imposible': `struct S; extern int & S::*a; extern void S::*b;`,
  'auto sin valor': `auto a; auto *b; const auto c; extern auto d; auto e[2] = {1, 2}; decltype(auto) *f = 0; const decltype(auto) g = 1;`,
  'el alias a medias': `using X int; using Y = ; using Z = int int a; using = int; int b;`,
  'el typedef con valor': `typedef int T = 3;`,
  'el retorno final mal puesto': `int (*f)() -> int; int g() -> int; auto *h() -> int; auto (i() -> int);`,
  'la plantilla a medias': `template int f(); template <class T int g(); template <class T> ; template <3> int h();`,
  'el concepto a medias': `template <class T> concept C 3; template <class T> concept D = ; template <class T> concept E = true int a;`,
  'el paquete que no lo es': `void f(int... a); template <class T> void g(T... a); template <class T> void h(T (&...a)[2]);`,
  'el valor por omisión del paquete': `template <class... Ts> void f(Ts... a = 1);`,
  'la enumeración a medias': `enum E { 1 }; enum F { a b }; enum G { a, ; int c;`,
  'la clase a medias': `struct S { int a; int b`,
  'dentro de una clase': `struct S { int ; foo a; int b; ; int c[; int d; }; int e;`,
  'el destructor a medias': `struct S { ~; }; int a;`,
  'la excepción que se quitó': `void f() throw(int);`,
  'un operador de tipo sin tipo': `int a = static_cast(3); int b = static_cast<int>3; int c = static_cast<int(3); int d;`,
  'decltype a medias': `decltype a; decltype(3 b; decltype() c;`,
  'el espacio de nombres que no lo es': `struct S {}; using namespace S; using namespace 3; using S; int a;`,
  'los signos que no existen': `int a @ 3; int b = 3 # 4; int c = \`x\`; int d;`,
  'la cadena sin cerrar': `const char* a = "hola; int b;
int c;`,
  'el carácter sin cerrar': `char a = 'a; int b;
int c;`,
  'el comentario sin cerrar': `int a; /* int b;`,
  'el número mal escrito': `int a = 3x; int b = 08; int c = 1.2.3; int d = 0xg; int e = 0b2; int f = 1uu; int g = 1'; int h = 1wb; int i = 1e; int j = 0x1.8; int k;`,
  'el miembro sin nombre': `struct S { int n; } s; int a = s.; int b = s.3; int c;`,
  'la plantilla sin argumentos': `template <class T> struct Caja {}; extern Caja a; extern Caja<int b; int c;`,
  'el atributo a medias': `[[nodiscard] int a(); [[ int b; alignas int c; alignas( int d;`,
  'el almacenamiento donde no va': `void f(static int a); using T = static int; int a = sizeof(extern int); void g(typedef int b);`,
  'el molde a medias': `int a = (int; int b = (int); int c = int; int d = sizeof(; int e = sizeof;`,
  'la condición a medias': `int a = 1 ? 2; int b = 1 ? : 2; int c = 1 ? 2 : ; int d;`,
  'los dos puntos dobles sueltos': `int ::a; :: b; std:: c; int d = ::; int e;`,
  'typename sin nombre': `template <class T> void f(typename a, typename 3); template <class T> struct S { typename T::x<int n; };`,
  'el operador que no existe': `struct S { int operator(int); int operator x(int); int operator; }; int a;`,
  'dos calificadores de objeto': `struct S { void f() const const; void g() & &; void h() const int; }; int a;`,
  'el parámetro del objeto fuera de sitio': `void f(this int a) ; struct S { void g(int a, this S b); };`,
  'sizeof de lo que no es un paquete': `struct S { int a[sizeof...(int)]; }; template <class T> struct R { int b[sizeof...(T)]; };`,
  'el constructor a medias': `struct S { S() : ; int n; }; struct T { T() : n; int n; }; struct U { U() : n(1); int n; }; struct V { V() : n(1), {} int n; }; struct W { W() : n(1 {} int n; };`,
  'el atómico que no puede ser': `_Atomic(int) a; int b;`,
  'sizeof de un paquete a medias': `template <class... Ts> struct S { int a[sizeof...]; int b[sizeof...(Ts]; };`,
});

const MAL_EN_C = lista(
  'c',
  'mal',
)({
  'referencias en C': `int a; int &b; int &&c; int d;`,
  'C no tiene punteros a miembro': `struct S { int n; }; int S::*a; int b;`,
  'dos tipos en C': `struct S { int n; }; int struct S a; typedef int T; T int b; int T c;`,
  'tipos que no existen en C': `long float a; signed _Bool b; unsigned _Complex double c; const d; short _BitInt(3) e;`,
  'el restrict fuera de sitio': `restrict int a; int restrict b; int (*restrict c)(int); typedef int T; restrict T d; typedef int Fn(int); restrict Fn *e;`,
  'array imposible en C': `struct S; struct S a[3]; int b[0]; void c[2]; int d[]( int ); int e[2][];`,
  'la función calificada en C': `typedef int Fn(int); const Fn a; const volatile Fn b;`,
  'variables imposibles en C': `struct Q; struct Q a; void f(void, int); struct S { int b[]; void c; int d; };`,
  'typedef con valor en C': `typedef int T = 3; auto a; constexpr int b;`,
  'el struct sin su palabra': `struct S { int n; }; S a; int b; S *c; enum E { uno }; E d;`,
  'el _BitInt a medias': `_BitInt a; _BitInt(3 b; int c;`,
  'el atómico imposible': `_Atomic(const int) a; _Atomic(int[3]) b; _Atomic(int(void)) c; _Atomic(_Atomic(int)) d; _Atomic() e; int f;`,
  'los números de C': `int a = 1z; int b = 0b12; double c = 1.0f16x; int d = 09;`,
  'el entero de bits sin signo': `double _BitInt(8) a;`,
});

const FUERA = [
  ...lista(
    'cpp',
    'fuera',
  )({
    'el preprocesador': `#define X 1
  #undef X
int a;`,
    'la comprobación al compilar': `static_assert(sizeof(int) == 4); int a;`,
    'el espacio de nombres': `namespace n { int a; } int b;`,
    'el ensamblador': `asm("nop"); int a;`,
    'la especialización': `template <class T> struct S {}; template <> struct S<int> {}; int a;`,
    'la especialización parcial': `template <class T> struct S {}; template <class T> struct S<T*> {}; int a;`,
    'la plantilla de plantillas': `template <template <class> class C> void f(); int a;`,
    'la función de conversión': `struct S { operator int(); int n; }; int a;`,
    'new y delete': `int* a = new int; int b;`,
    typeid: `auto& a = typeid(int); int b;`,
    'la comprobación dentro de una clase': `struct S { static_assert(true); int n; }; int a;`,
    'los enlaces estructurados': `int v[2]; auto [a, b] = v; int c;`,
    'la guía de deducción': `template <class T> struct Caja { Caja(T); }; template <class T> Caja(T) -> Caja<T>; int a;`,
  }),
  ...lista('cpp', 'fuera', true)({ 'lanzar una excepción': `int a = 1; a ? throw 1 : 2; int b;` }),
  ...lista(
    'c',
    'fuera',
  )({
    'la comprobación al compilar en C': `_Static_assert(1, "bien"); static_assert(1); int a;`,
    'la elección por tipo': `int a = _Generic(1, int: 2); int b;`,
  }),
];

export const CATALOGO: readonly Ejemplo[] = [
  ...EN_CPP,
  ...EN_BLOQUE,
  ...EN_C,
  ...C_EN_BLOQUE,
  ...MAL_EN_CPP,
  ...MAL_EN_C,
  ...FUERA,
];

const numeros = (textos: string): readonly string[] => textos.trim().split(/\s+/u);

/** Números bien y mal escritos, según el lenguaje en el que valgan. */
export const NUMEROS = {
  siempre: numeros(`0 7 10 1'000 017 0'17 0x1F 0Xab'cd 0b101 0B1'0 3u 3U 3l 3L 3ll 3LL 3ul 3uL 3Ull 3LLU 3lu
    1. .5 1.5 1.5f 1.5F 1.5l 1.5L 1e3 1E+3 1e-3 1.e2 .5e1 1'0.0'1 1e1'0 0x1p3 0x1.8p1 0x.8P-1 0x1.p2f 010.5
    09.5 09e1`),
  nunca: numeros(`08 019 0x 0xg 0b 0b2 0b12 3x 3uu 3lul 3lL 1.2.3 1.5u 1.5x 1e 1e+ 0x1.8 0x.8 0x1p 0xp1
    1.5ff`),
  cpp: numeros('3z 3uz 3Zu 1.5f16 1.5F32 1.5f64 1.5f128 1.5bf16 1.5BF16'),
  c: numeros('3wb 3uwb 3WBu 3WB 1.5df 1.5dd 1.5dl 1.5DF 1.5DD 1.5DL'),
} as const;
