#include "nombre.hpp"
#include <cstddef>
#include <print>

template <typename... Tipos>
void que_llega(Tipos const&...) {
    std::print("{}:", sizeof...(Tipos));
    (std::print(" {}", nombre<Tipos>()), ...);
    std::println("");
}

template <typename T, std::size_t N>
constexpr std::size_t cuantos(T const (&)[N]) { return N; }

int main() {
    que_llega(7, 2.5, 'a');
    que_llega();
    int notas[]{7, 9, 4};
    static_assert(cuantos(notas) == 3);
    int al_reves[cuantos(notas)]{};
    std::println("{} {}", cuantos(al_reves), cuantos("hola"));
}
