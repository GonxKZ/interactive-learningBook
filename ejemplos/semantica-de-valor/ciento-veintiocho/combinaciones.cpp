// Qué hace el compilador con cada función especial en las 128 combinaciones de declarar o no cada una.
#include <print>
#include <type_traits>
#include <utility>

// Al copiarse podría lanzar una excepción, y al moverse promete que no. Así se distingue lo uno de lo otro.
struct Dentro {
    Dentro() = default;
    Dentro(Dentro const&) {}
    Dentro(Dentro&&) noexcept {}
    Dentro& operator=(Dentro const&) { return *this; }
    Dentro& operator=(Dentro&&) noexcept { return *this; }
};

#define SI_0(...)
#define SI_1(...) __VA_ARGS__

// Por defecto, otro constructor, destructor, copia, asignación de copia, movimiento y asignación de movimiento.
#define CLASE(N, D, O, X, C, AC, M, AM)        \
    struct N {                                 \
        Dentro d;                              \
        SI_##D(N() = default;)                 \
        SI_##O(explicit N(int) {})             \
        SI_##X(~N() {})                        \
        SI_##C(N(N const&) = default;)         \
        SI_##AC(N& operator=(N const&) = default;) \
        SI_##M(N(N&&) = default;)              \
        SI_##AM(N& operator=(N&&) = default;)  \
    };
#include "clases.inc"
#undef CLASE

template <class T>
void contar(char const* declaradas) {
    auto como = [](bool compila, bool promete) { return !compila ? "-" : promete ? "mueve" : "copia"; };
    // Un destructor que podría lanzar haría que nada prometiera nada, y los de aquí no lanzan.
    std::println("{} {} {} {} {} {}", declaradas, std::is_default_constructible_v<T> ? "si" : "-",
        como(std::is_constructible_v<T, T const&>, false), como(std::is_assignable_v<T&, T const&>, false),
        como(std::is_constructible_v<T, T&&>, std::is_nothrow_constructible_v<T, T&&>),
        como(std::is_assignable_v<T&, T&&>, std::is_nothrow_assignable_v<T&, T&&>));
}

int main() {
#define CLASE(N, D, O, X, C, AC, M, AM) contar<N>(#D #O #X #C #AC #M #AM);
#include "clases.inc"
}
