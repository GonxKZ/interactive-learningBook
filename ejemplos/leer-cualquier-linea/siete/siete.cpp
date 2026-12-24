#include <concepts>
#include <print>
#include <string>
#include <type_traits>

int numero = 10;
int const* const p = &numero;
int (*funciones[4])(double);

template <class T>
void f(T const&) { std::println("3. {}", std::same_as<T, char[5]>); }

auto suma(auto a, auto b) { return a + b; }

void g(int&) { std::println("7. se puede cambiar"); }
void g(int&&) { std::println("7. se puede vaciar"); }
template <class T>
void h(T&& x) { g(x); }

int main() {
    static_assert(std::same_as<decltype(p), int const* const>);
    numero = 11;
    std::println("1. {}", *p);

    static_assert(std::extent_v<decltype(funciones)> == 4);
    static_assert(std::same_as<decltype(funciones[0]), int (*&)(double)>);

    f("hola");
    static_assert(std::same_as<decltype(suma('a', 'b')), int>);

    int n = 10;
    decltype(auto) x = (n);
    x = 5;
    std::println("5. {}", n);

    h(7);
}
