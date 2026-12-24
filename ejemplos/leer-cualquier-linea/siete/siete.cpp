#include <concepts>
#include <print>
#include <string>

int numero = 10;
int const* const p = &numero;  // 1

int (*funciones[4])(double);  // 2
int trunca(double x) { return static_cast<int>(x); }

template <class T>
void f(T const&) { std::println("3. {}", std::same_as<T, char[5]>); }  // 3

auto suma(auto a, auto b) { return a + b; }  // 4

void quinto() {
    int n = 10;
    decltype(auto) x = (n);  // 5
    x = 5;
    std::println("5. {}", n);
}

template <class T>
    requires requires(T x) { x.size(); }  // 6
void medir(T const& x) { std::println("6. {}", x.size()); }

void g(int&) { std::println("7. se puede cambiar"); }
void g(int&&) { std::println("7. se puede vaciar"); }
template <class T>
void h(T&& x) { g(x); }  // 7

int main() {
    numero = 11;
    std::println("1. {}", *p);
    funciones[0] = trunca;
    std::println("2. {}", funciones[0](2.9));
    f("hola");
    std::println("4. {}", suma('a', 'b'));
    quinto();
    medir(std::string{"hola"});
    h(7);
}

static_assert(std::same_as<decltype(p), int const* const>);
static_assert(std::same_as<decltype(funciones[0]), int (*&)(double)>);
static_assert(std::same_as<decltype(suma('a', 'b')), int>);
