#include "nombre.hpp"
#include <print>

template <typename T> void valor(T) { std::println("  T        {}", nombre<T>()); }
template <typename T> void referencia(T&) { std::println("  T&       {}", nombre<T>()); }
template <typename T> void solo_mirar(T const&) { std::println("  T const& {}", nombre<T>()); }

int doble(int n) { return 2 * n; }

int main() {
    int const fija = 7;
    int notas[3]{};
    std::println("int const");
    valor(fija);
    referencia(fija);
    solo_mirar(fija);
    std::println("int[3]");
    valor(notas);
    referencia(notas);
    solo_mirar(notas);
    std::println("una función");
    valor(doble);
    referencia(doble);
}
