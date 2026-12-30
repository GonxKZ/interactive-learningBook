#ifdef DOS_ANGULOS
template <typename T> struct Caja {};
Caja<Caja<int>> caja;
#endif
#ifdef DOBLE_AMPERSAND
int&& r = 5;
#endif
#ifdef THIS_AMPERSAND
struct S { void f() &; void f() &&; };
#endif
#ifdef DECLTYPE
int x;
decltype((x)) y = x;
#endif
#ifdef LLAVES
int n{5};
#endif
#ifdef LAMBDA
void f() { [] {}(); }
#endif
#ifdef ATRIBUTO
[[noreturn]] void f();
#endif
#ifdef VARIOS_INDICES
struct S { int operator[](int, int); };
int n = S()[1, 2];
#endif
#ifdef LIGADURA
struct S { int a, b; };
void f() { auto [x, y] = S(); (void)x; (void)y; }
#endif
#ifdef FOR_DE_RANGO
void f() { int v[3] = {1, 2, 3}; for (int n : v) (void)n; }
#endif
#ifdef BITS_CON_VALOR
struct S { int n : 1 = 0; };
#endif
#ifdef RETORNO_FINAL
auto f() -> int;
#endif
#ifdef GUIA
template <typename T> struct Caja { Caja(T); };
Caja(const char*) -> Caja<int>;
#endif
#ifdef PAQUETE
template <typename... Ts> void f(Ts...);
#endif
#ifdef PLIEGUE
template <typename... Ts> int f(Ts... v) { return (v + ...); }
#endif
#ifdef INDICE_DE_PAQUETE
template <typename... Ts> using Primero = Ts...[0];
#endif
#ifdef REQUISITO
template <typename T, typename U> concept Es = true;
template <typename T> concept C = requires(T a) { { a + a } -> Es<int>; };
#endif
#ifdef ESPACIO_ANIDADO
namespace a::b {}
#endif
#ifdef ESPACIO_INLINE
inline namespace a {}
#endif
#ifdef ALIAS_CON_USING
using entero = int;
#endif
