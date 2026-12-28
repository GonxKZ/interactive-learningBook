#include <print>
#include <type_traits>

template <typename T>
void escribir(T const& x) {
    if constexpr (std::is_arithmetic_v<T>)
        std::println("número {}", x);
    else if constexpr (std::is_pointer_v<T>)
        std::println("puntero a {}", *x);
    else
        static_assert(false, "escribir solo sabe de números y de punteros");
}

int main() {
    int nota = 7;
    escribir(nota);
    escribir(&nota);
#ifdef PUNTO
    struct Punto {} p;
    escribir(p);
#endif
}
